import { expect, it } from "vitest";
import {
  MemoryStorage,
  SaveService,
  storySaveKeys,
} from "../../src/game/save.ts";
import production from "../../src/game/production.json";
import { applyActions, initialProgress } from "../../src/game/progress.ts";
import { createStory } from "../../src/game/story.ts";
import type { StorySource } from "../../src/game/story.ts";

function first<T>(entries: T[]): T {
  const entry = entries[0];
  if (!entry) throw new Error("Missing fixture entry");
  return entry;
}

const source = () => structuredClone(production) as StorySource;

it("rejects duplicate nodes, unknown conditions and dialogue cycles", () => {
  const duplicate = source();
  duplicate.scenes.push(first(duplicate.scenes));
  expect(() => createStory(duplicate)).toThrow(/duplicado/);
  const condition = source();
  first(condition.checkpoints).conditions = [{ kind: "event", id: "unknown" }];
  expect(() => createStory(condition)).toThrow(/Condición narrativa/);
  const cycle = source();
  first(cycle.dialogues).nextId = first(cycle.dialogues).id;
  expect(() => createStory(cycle)).toThrow(/Ciclo narrativo/);
});

it("keeps planned chapters unavailable as transition targets", () => {
  const catalog = createStory(source());
  expect(catalog.plannedChapters.get("chapter-02")?.title).toContain("frente");
  const result = applyActions(
    initialProgress(catalog),
    [
      { kind: "complete-chapter", id: "chapter-01" },
      { kind: "advance-chapter", id: "chapter-01" },
    ],
    catalog,
  );
  expect(result.checkpointId).toBeUndefined();
  expect(result.progress.unlockedChapters).toEqual(["chapter-01"]);

  const invalid = source();
  first(first(invalid.scenes).interactions).action = {
    kind: "transition",
    id: "chapter-02",
  };
  expect(() => createStory(invalid)).toThrow(/Acción narrativa inválida/);
});

it.each(["0.2.0", "0.2.1"])(
  "restores an old Conexión checkpoint from %s without rewriting its backup",
  (gameVersion) => {
    const data = source();
    first(data.chapters).events.push("connection-ceremony-completed");
    const checkpoint = data.checkpoints.find(
      (entry) => entry.id === "chapter-01-connection",
    );
    checkpoint?.conditions?.push({
      kind: "event",
      id: "connection-ceremony-completed",
    });
    const catalog = createStory(data);
    const backup = JSON.stringify({
      schemaVersion: 1,
      savedAt: "2026-12-14T12:00:00.000Z",
      gameVersion,
      progress: {
        ...initialProgress(catalog),
        checkpointId: "chapter-01-connection",
        player: { characterId: "paulina", outfitId: "garden", direction: "up" },
        completedEvents: ["first-conversation-read"],
        completedObjectives: ["read-first-conversation"],
        collectedFragments: ["connection"],
      },
    });
    const storage = new MemoryStorage();
    storage.setItem(storySaveKeys.primary, "{");
    storage.setItem(storySaveKeys.backup, backup);
    const service = new SaveService(storage, undefined, {
      ...storySaveKeys,
      catalog,
    });
    expect(service.inspect()).toMatchObject({
      kind: "recovered",
      save: {
        progress: {
          checkpointId: "chapter-01-first-message",
          player: { outfitId: "garden", direction: "up" },
          collectedFragments: ["connection"],
        },
      },
    });
    expect(storage.getItem(storySaveKeys.backup)).toBe(backup);
    expect(storage.getItem(storySaveKeys.primary)).toBe("{");
  },
);
