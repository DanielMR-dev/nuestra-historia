import { describe, expect, it } from "vitest";
import {
  applyActions,
  atCheckpoint,
  initialProgress,
  resolveCheckpoint,
} from "../../src/game/progress.ts";
import {
  loadSettings,
  MemoryStorage,
  readSave,
  saveKeys,
  SaveService,
} from "../../src/game/save.ts";

const firstDate = "2026-12-14T12:00:00.000Z";
const nextDate = "2026-12-14T12:01:00.000Z";
const initial = initialProgress;
const envelope = (progress: unknown, schemaVersion = 1) =>
  JSON.stringify({
    schemaVersion,
    gameVersion: "0.1.0",
    savedAt: firstDate,
    progress,
  });

function withFragment() {
  const result = applyActions(initial(), [
    { kind: "fragment", id: "test-fragment" },
  ]);
  const checkpoint = resolveCheckpoint(result.progress, "prototype-fragment");
  if (!checkpoint) throw new Error("Falta el checkpoint de prueba");
  return atCheckpoint(result.progress, checkpoint, "sport");
}

class FailingStorage extends MemoryStorage {
  failOn?: string;
  failRemoval = false;
  unreadable = false;
  override getItem(key: string) {
    if (this.unreadable)
      throw new DOMException("Deshabilitado", "SecurityError");
    return super.getItem(key);
  }
  override setItem(key: string, value: string) {
    if (key === this.failOn)
      throw new DOMException("Sin espacio", "QuotaExceededError");
    super.setItem(key, value);
  }
  override removeItem(key: string) {
    if (this.failRemoval)
      throw new DOMException("Deshabilitado", "SecurityError");
    super.removeItem(key);
  }
}

describe("guardado de checkpoints", () => {
  it("crea, serializa y recupera una partida con una copia del checkpoint anterior", () => {
    const storage = new MemoryStorage();
    const dates = [firstDate, nextDate];
    const save = new SaveService(
      storage,
      () => new Date(dates.shift() ?? firstDate),
    );
    expect(save.inspect()).toEqual({ kind: "empty" });
    expect(save.write(initial(), true)).toBe("saved");
    expect(save.write(withFragment())).toBe("saved");
    const status = new SaveService(storage).inspect();
    expect(status).toMatchObject({
      kind: "valid",
      save: { schemaVersion: 1, savedAt: nextDate, progress: withFragment() },
    });
    expect(readSave(storage.getItem(saveKeys.backup))).toMatchObject({
      kind: "valid",
      save: { savedAt: firstDate, progress: initial() },
    });
  });

  it("protege datos dañados hasta la confirmación de reemplazo", () => {
    const storage = new MemoryStorage();
    storage.setItem(saveKeys.primary, "{");
    const save = new SaveService(storage);
    expect(save.inspect()).toEqual({ kind: "corrupt" });
    expect(save.write(initial())).toBe("protected");
    expect(storage.getItem(saveKeys.primary)).toBe("{");
    expect(save.write(initial(), true)).toBe("saved");
  });

  it("recupera el respaldo ante corrupción y lo conserva al escribir la primera vez", () => {
    const storage = new MemoryStorage();
    storage.setItem(saveKeys.backup, envelope(initial()));
    storage.setItem(saveKeys.primary, "{");
    const save = new SaveService(storage);
    expect(save.inspect()).toMatchObject({
      kind: "recovered",
      save: { progress: initial() },
    });
    expect(save.write(withFragment())).toBe("saved");
    expect(storage.getItem(saveKeys.backup)).toBe(envelope(initial()));
  });

  it("migra el fixture anterior sin tocar su representación en disco", () => {
    const storage = new MemoryStorage();
    const legacy = Object.fromEntries(
      Object.entries(initial()).filter(
        ([key]) =>
          ![
            "completedObjectives",
            "completedEvents",
            "collectedItems",
            "narrativeFlags",
            "choices",
          ].includes(key),
      ),
    );
    storage.setItem(saveKeys.primary, envelope(legacy, 0));
    expect(new SaveService(storage).inspect()).toMatchObject({
      kind: "valid",
      save: { schemaVersion: 1, progress: initial() },
    });
    expect(readSave(storage.getItem(saveKeys.primary))).toMatchObject({
      kind: "valid",
      migrated: true,
    });
    expect(readSave(envelope(legacy))).toEqual({ kind: "corrupt" });
  });

  it.each([saveKeys.primary, saveKeys.backup])(
    "protege una versión futura en %s incluso al reiniciar",
    (key) => {
      const storage = new MemoryStorage();
      storage.setItem(key, envelope({}, 9));
      const save = new SaveService(storage);
      expect(save.inspect()).toEqual({ kind: "future" });
      expect(save.write(initial(), true)).toBe("protected");
      expect(storage.getItem(key)).toBe(envelope({}, 9));
    },
  );

  it.each([
    { checkpointId: "unknown" },
    { sceneId: "unknown" },
    { chapterId: "unknown" },
    { player: { ...initial().player, outfitId: "unknown" } },
    { player: { ...initial().player, direction: "diagonal" } },
    { collectedFragments: ["test-fragment", "test-fragment"] },
    { completedEvents: ["unknown"] },
    { choices: { "guide-choice": "unknown" } },
    { unlockedChapters: [] },
    { checkpointId: "prototype-fragment" },
  ])("rechaza progreso inválido %j", (override) => {
    expect(readSave(envelope({ ...initial(), ...override }))).toEqual({
      kind: "corrupt",
    });
  });

  it("reinicia únicamente las claves de progreso y conserva preferencias", () => {
    const storage = new MemoryStorage();
    storage.setItem(saveKeys.primary, envelope(withFragment()));
    storage.setItem(saveKeys.backup, envelope(initial()));
    storage.setItem(saveKeys.settings, '{"touch":"on","master":0}');
    storage.setItem("another-app", "intact");
    const save = new SaveService(storage);
    save.inspect();
    expect(save.write(initial(), true)).toBe("saved");
    expect(storage.getItem(saveKeys.backup)).toBeNull();
    expect(storage.getItem("another-app")).toBe("intact");
    expect(loadSettings(storage)).toMatchObject({ touch: "on", master: 0 });
  });

  it("permite detectar indisponibilidad y evita cambios parciales del guardado activo", () => {
    const storage = new FailingStorage();
    storage.unreadable = true;
    const save = new SaveService(storage);
    expect(save.inspect()).toEqual({ kind: "unavailable" });
    expect(save.write(initial())).toBe("failed");
    storage.unreadable = false;
    save.inspect();
    expect(save.write(initial())).toBe("saved");
    const original = storage.getItem(saveKeys.primary);
    for (const key of [saveKeys.backup, saveKeys.primary]) {
      storage.failOn = key;
      expect(save.write(withFragment())).toBe("failed");
      expect(storage.getItem(saveKeys.primary)).toBe(original);
    }
    storage.failOn = undefined;
    expect(save.write(withFragment())).toBe("saved");
  });

  it("informa fallo de limpieza y reintenta sin volver a respaldar progreso previo", () => {
    const storage = new FailingStorage();
    storage.setItem(saveKeys.primary, envelope(withFragment()));
    storage.setItem(saveKeys.backup, envelope(withFragment()));
    const save = new SaveService(storage);
    save.inspect();
    storage.failRemoval = true;
    expect(save.write(initial(), true)).toBe("saved-cleanup-failed");
    expect(save.inspect()).toMatchObject({
      kind: "valid",
      save: { progress: initial() },
    });
    storage.failRemoval = false;
    expect(save.write(initial())).toBe("saved");
    expect(storage.getItem(saveKeys.backup)).toBeNull();
  });

  it("bloquea el reemplazo desde una sesión cuyo guardado observado cambió", () => {
    const storage = new MemoryStorage();
    const a = new SaveService(storage);
    const b = new SaveService(storage);
    a.inspect();
    b.inspect();
    expect(a.write(withFragment())).toBe("saved");
    expect(b.externalChange()).toBe(true);
    expect(b.write(initial(), true)).toBe("conflict");
    expect(a.inspect()).toMatchObject({
      kind: "valid",
      save: { progress: withFragment() },
    });
  });
});
