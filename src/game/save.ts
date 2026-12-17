import { record } from "./catalog.ts";
import { isProgress } from "./progress.ts";
import type { Progress } from "./progress.ts";
import { story } from "./story.ts";
import game from "../../package.json" with { type: "json" };

export const saveKeys = {
  primary: "nuestra-historia:save",
  backup: "nuestra-historia:save:backup",
  settings: "nuestra-historia:settings",
} as const;

export const storySaveKeys = {
  primary: "nuestra-historia:story:save",
  backup: "nuestra-historia:story:save:backup",
} as const;

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class LocalStorageAdapter implements SaveStorage {
  getItem(key: string) {
    return window.localStorage.getItem(key);
  }
  setItem(key: string, value: string) {
    window.localStorage.setItem(key, value);
  }
  removeItem(key: string) {
    window.localStorage.removeItem(key);
  }
}

export class MemoryStorage implements SaveStorage {
  private values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
}

export interface Save {
  schemaVersion: 1;
  gameVersion: string;
  savedAt: string;
  progress: Progress;
}

type ReadResult =
  | { kind: "valid"; save: Save; migrated: boolean }
  | { kind: "empty" | "corrupt" | "future" };
type Snapshot = { primary: string | null; backup: string | null };
export type SaveStatus =
  | { kind: "valid" | "recovered"; save: Save; protected: boolean }
  | { kind: "empty" | "corrupt" | "future" | "unavailable" };
export type WriteResult =
  | "saved"
  | "saved-cleanup-failed"
  | "invalid"
  | "protected"
  | "conflict"
  | "failed";

function validDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

function restoreLegacyConnection(progress: unknown, catalog: typeof story) {
  if (
    !record(progress) ||
    progress.chapterId !== "chapter-01" ||
    progress.sceneId !== "brazil-bedroom" ||
    progress.checkpointId !== "chapter-01-connection" ||
    !Array.isArray(progress.completedEvents) ||
    progress.completedEvents.length !== 1 ||
    progress.completedEvents[0] !== "first-conversation-read" ||
    !Array.isArray(progress.collectedFragments) ||
    progress.collectedFragments.length !== 1 ||
    progress.collectedFragments[0] !== "connection"
  )
    return;
  const restored = { ...progress, checkpointId: "chapter-01-first-message" };
  if (isProgress(restored, catalog)) return restored;
}

export function readSave(raw: string | null, catalog = story): ReadResult {
  if (raw === null) return { kind: "empty" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { kind: "corrupt" };
  }
  if (!record(parsed)) return { kind: "corrupt" };
  const { schemaVersion, gameVersion, savedAt } = parsed;
  if (
    typeof schemaVersion === "number" &&
    Number.isInteger(schemaVersion) &&
    schemaVersion > 1
  )
    return { kind: "future" };
  if (
    (schemaVersion !== 0 && schemaVersion !== 1) ||
    typeof gameVersion !== "string" ||
    !/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(gameVersion) ||
    !validDate(savedAt)
  )
    return { kind: "corrupt" };
  let progress = parsed.progress;
  if (schemaVersion === 0 && record(progress)) {
    progress = {
      completedObjectives: [],
      completedEvents: [],
      collectedItems: [],
      narrativeFlags: {},
      choices: {},
      ...progress,
    };
  }
  const accepted = isProgress(progress, catalog)
    ? progress
    : restoreLegacyConnection(progress, catalog);
  if (!accepted) return { kind: "corrupt" };
  return {
    kind: "valid",
    save: { schemaVersion: 1, gameVersion, savedAt, progress: accepted },
    migrated: schemaVersion === 0 || accepted !== progress,
  };
}

export class SaveService {
  private observed?: Snapshot;
  private changed = false;
  private cleanupPending = false;

  constructor(
    private readonly storage: SaveStorage,
    private readonly now = () => new Date(),
    private readonly slot: {
      primary: string;
      backup: string;
      catalog: typeof story;
    } = { ...saveKeys, catalog: story },
  ) {}

  private snapshot(): Snapshot {
    return {
      primary: this.storage.getItem(this.slot.primary),
      backup: this.storage.getItem(this.slot.backup),
    };
  }

  inspect(): SaveStatus {
    try {
      this.observed = this.snapshot();
      this.changed = false;
      const primary = readSave(this.observed.primary, this.slot.catalog);
      const backup = readSave(this.observed.backup, this.slot.catalog);
      const future = primary.kind === "future" || backup.kind === "future";
      if (primary.kind === "valid")
        return { kind: "valid", save: primary.save, protected: future };
      if (backup.kind === "valid")
        return { kind: "recovered", save: backup.save, protected: future };
      if (future) return { kind: "future" };
      return {
        kind:
          primary.kind === "corrupt" || backup.kind === "corrupt"
            ? "corrupt"
            : "empty",
      };
    } catch {
      this.observed = undefined;
      return { kind: "unavailable" };
    }
  }

  externalChange(): boolean {
    if (!this.observed || this.changed) return this.changed;
    try {
      const current = this.snapshot();
      this.changed =
        current.primary !== this.observed.primary ||
        current.backup !== this.observed.backup;
    } catch {
      return false;
    }
    return this.changed;
  }

  write(progress: Progress, replace = false): WriteResult {
    return this.commit(progress, replace);
  }

  async writeExclusive(
    progress: Progress,
    replace = false,
  ): Promise<WriteResult> {
    if (typeof navigator !== "undefined" && navigator.locks) {
      let entered = false;
      try {
        return await navigator.locks.request(this.slot.primary, () => {
          entered = true;
          return this.commit(progress, replace);
        });
      } catch {
        if (entered) return "failed";
      }
    }
    return this.commit(progress, replace);
  }

  private commit(progress: Progress, replace: boolean): WriteResult {
    const observed = this.observed;
    if (!observed) return "failed";
    if (!isProgress(progress, this.slot.catalog)) return "invalid";
    if (this.changed) return "conflict";
    try {
      const current = this.snapshot();
      if (
        current.primary !== observed.primary ||
        current.backup !== observed.backup
      ) {
        this.changed = true;
        return "conflict";
      }
    } catch {
      return "failed";
    }
    const primary = readSave(observed.primary, this.slot.catalog);
    const backup = readSave(observed.backup, this.slot.catalog);
    if (primary.kind === "future" || backup.kind === "future")
      return "protected";
    const hasRecoverable = primary.kind === "valid" || backup.kind === "valid";
    if (
      !replace &&
      !hasRecoverable &&
      (primary.kind === "corrupt" || backup.kind === "corrupt")
    )
      return "protected";
    try {
      const raw = JSON.stringify({
        schemaVersion: 1,
        gameVersion: game.version,
        savedAt: this.now().toISOString(),
        progress,
      } satisfies Save);
      if (readSave(raw, this.slot.catalog).kind !== "valid") return "invalid";
      if (
        !replace &&
        !this.cleanupPending &&
        primary.kind === "valid" &&
        observed.primary !== null
      ) {
        this.storage.setItem(this.slot.backup, observed.primary);
        observed.backup = observed.primary;
      }
      this.storage.setItem(this.slot.primary, raw);
      observed.primary = raw;
      if (replace || this.cleanupPending) {
        this.cleanupPending = true;
        try {
          this.storage.removeItem(this.slot.backup);
          observed.backup = null;
          this.cleanupPending = false;
        } catch {
          return "saved-cleanup-failed";
        }
      }
      return "saved";
    } catch {
      return "failed";
    }
  }
}

export interface Settings {
  master: number;
  music: number;
  effects: number;
  textSpeed: number;
  reducedMotion: boolean;
  ambientEffects: boolean;
  touch: "auto" | "on" | "off";
}

export const defaultSettings: Settings = {
  master: 0.5,
  music: 0.18,
  effects: 0.4,
  textSpeed: 1,
  reducedMotion: false,
  ambientEffects: true,
  touch: "auto",
};

export function loadSettings(
  storage: SaveStorage,
  reducedMotion = false,
): Settings {
  const defaults = { ...defaultSettings, reducedMotion };
  try {
    const raw: unknown = JSON.parse(
      storage.getItem(saveKeys.settings) ?? "null",
    );
    if (!record(raw)) return defaults;
    const range = (
      value: unknown,
      min: number,
      max: number,
      fallback: number,
    ) =>
      typeof value === "number" &&
      Number.isFinite(value) &&
      value >= min &&
      value <= max
        ? value
        : fallback;
    return {
      master: range(raw.master, 0, 1, defaults.master),
      music: range(raw.music, 0, 1, defaults.music),
      effects: range(raw.effects, 0, 1, defaults.effects),
      textSpeed: range(raw.textSpeed, 0.5, 2, defaults.textSpeed),
      reducedMotion:
        typeof raw.reducedMotion === "boolean"
          ? raw.reducedMotion
          : defaults.reducedMotion,
      ambientEffects:
        typeof raw.ambientEffects === "boolean"
          ? raw.ambientEffects
          : defaults.ambientEffects,
      touch: raw.touch === "on" || raw.touch === "off" ? raw.touch : "auto",
    };
  } catch {
    return defaults;
  }
}
