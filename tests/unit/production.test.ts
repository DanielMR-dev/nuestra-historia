import { describe, expect, it } from "vitest";
import {
  applyActions,
  atCheckpoint,
  initialProgress,
  isProgress,
  meets,
  nearestInteraction,
  resolveCheckpoint,
} from "../../src/game/progress.ts";
import {
  MemoryStorage,
  SaveService,
  saveKeys,
  storySaveKeys,
} from "../../src/game/save.ts";
import { productionStory, safeSpawn } from "../../src/game/story.ts";

describe("catálogo de producción", () => {
  it("inicia en la habitación y mantiene las interacciones fuera de los sólidos", () => {
    const progress = initialProgress(productionStory);
    expect(progress).toMatchObject({
      chapterId: "chapter-01",
      sceneId: "brazil-bedroom",
      checkpointId: "chapter-01-bedroom-start",
      player: { outfitId: "home-denim", direction: "down" },
    });
    const scene = productionStory.scenes.get(progress.sceneId);
    if (!scene) throw new Error("Falta la habitación");
    expect(scene.background).toMatchObject({ width: 640, height: 384 });
    expect(scene.solids).toHaveLength(13);
    expect(scene.interactions).toHaveLength(8);
    expect(scene.environment?.lights).toHaveLength(6);
    for (const entry of scene.interactions) {
      expect(safeSpawn(scene, entry)).toBe(true);
      expect(
        nearestInteraction(scene.interactions, progress, entry, "up"),
      ).toBe(entry);
    }
    expect(safeSpawn(scene, { x: 100, y: 249 })).toBe(false);
    expect(safeSpawn(scene, { x: 450, y: 190 })).toBe(false);
    expect(safeSpawn(scene, { x: 480, y: 223 })).toBe(false);
    expect(isProgress(progress, productionStory)).toBe(true);
    expect(isProgress(progress)).toBe(false);
  });

  it("guarda el primer intercambio y reserva Conexión para la ceremonia", () => {
    const story = productionStory;
    const progress = initialProgress(story);
    const end = "chapter-01-first-message";
    const notification = story.dialogues.get("chapter-01-phone-notification");
    const reply = story.dialogues.get("chapter-01-chat-first-end");
    if (!notification || !reply?.actions)
      throw new Error("Falta el diálogo del celular");
    expect(meets(progress, notification.conditions)).toBe(true);
    expect(resolveCheckpoint(progress, end, story)).toBeUndefined();

    const result = applyActions(progress, reply.actions, story);
    expect(result).toMatchObject({
      checkpointId: end,
    });
    expect(meets(result.progress, notification.conditions)).toBe(false);
    const checkpoint = resolveCheckpoint(result.progress, end, story);
    if (!checkpoint) throw new Error("Falta el checkpoint de la conversación");
    const saved = atCheckpoint(result.progress, checkpoint, "garden", story);
    expect(saved.player).toMatchObject({ outfitId: "garden", direction: "up" });
    expect(isProgress(saved, story)).toBe(true);
    expect(isProgress({ ...saved, completedEvents: [] }, story)).toBe(false);
    expect(isProgress({ ...saved, completedObjectives: [] }, story)).toBe(
      false,
    );
    expect(saved.collectedFragments).toEqual([]);
    expect(
      resolveCheckpoint(saved, "chapter-01-connection", story),
    ).toBeUndefined();
    expect(applyActions(saved, reply.actions, story).progress).toEqual(saved);
  });

  it("aísla las escrituras, la recuperación y los conflictos de cada ranura", () => {
    const storage = new MemoryStorage();
    const legacy = new SaveService(storage);
    const production = new SaveService(storage, undefined, {
      ...storySaveKeys,
      catalog: productionStory,
    });
    const storyProgress = initialProgress(productionStory);
    const legacyProgress = initialProgress();
    legacy.inspect();
    production.inspect();
    expect(production.write(legacyProgress)).toBe("invalid");
    expect(legacy.write(legacyProgress)).toBe("saved");
    expect(legacy.write(legacyProgress)).toBe("saved");
    storage.setItem(saveKeys.settings, '{"touch":"on"}');
    const legacyPrimary = storage.getItem(saveKeys.primary);
    const legacyBackup = storage.getItem(saveKeys.backup);

    expect(production.externalChange()).toBe(false);
    expect(production.write(storyProgress, true)).toBe("saved");
    expect(production.write(storyProgress)).toBe("saved");
    expect(legacy.externalChange()).toBe(false);
    expect(legacy.write(storyProgress)).toBe("invalid");
    storage.setItem(storySaveKeys.primary, "{");
    expect(production.inspect().kind).toBe("recovered");
    expect(production.write(storyProgress, true)).toBe("saved");
    expect(storage.getItem(saveKeys.primary)).toBe(legacyPrimary);
    expect(storage.getItem(saveKeys.backup)).toBe(legacyBackup);
    expect(storage.getItem(saveKeys.settings)).toBe('{"touch":"on"}');
  });
});

it("unlocks Paulina's WhatsApp-style conversation after the boxing memory", () => {
  const story = productionStory;
  const progress = initialProgress(story);
  const first = story.dialogues.get("chapter-01-chat-mutual-1");
  const last = story.dialogues.get("chapter-01-chat-mutual-5");
  if (!first || !last?.actions) throw new Error("Missing mutual conversation");
  expect(first).toMatchObject({
    speaker: "paulina",
    platform: "whatsapp",
    separator: "Tiempo después…",
  });
  expect(meets(progress, first.conditions)).toBe(false);
  progress.completedEvents = [
    "first-conversation-read",
    "boxing-memory-completed",
  ];
  expect(meets(progress, first.conditions)).toBe(true);
  const result = applyActions(progress, last.actions, story);
  expect(result.checkpointId).toBe("chapter-01-mutual-interest");
  expect(result.progress.collectedFragments).toEqual([]);
  expect(
    resolveCheckpoint(result.progress, "chapter-01-mutual-interest", story),
  ).toBeDefined();
});

it("confirms the proposal and simulated call at the same safe checkpoint", () => {
  const story = productionStory;
  const progress = initialProgress(story);
  progress.completedEvents = [
    "first-conversation-read",
    "boxing-memory-completed",
    "mutual-interest-established",
    "colombia-sequence-completed",
  ];
  const proposal = story.dialogues.get("chapter-01-call-proposal");
  const call = story.cinematics.get("chapter-01-call");
  expect(proposal?.speaker).toBe("paulina");
  expect(
    resolveCheckpoint(progress, "chapter-01-video-call", story),
  ).toBeUndefined();
  const result = applyActions(progress, call?.actions ?? [], story);
  expect(result.progress.completedEvents.slice(-2)).toEqual([
    "video-call-proposed",
    "video-call-sequence-completed",
  ]);
  expect(
    resolveCheckpoint(result.progress, "chapter-01-video-call", story),
  ).toBeDefined();
  expect(result.progress.collectedFragments).toEqual([]);
});

it.each([false, true])(
  "confirms the ceremony exactly once with legacy fragment=%s",
  (legacy) => {
    const story = productionStory;
    const progress = initialProgress(story);
    const fragment = story.fragments.get("connection");
    const ceremony = story.cinematics.get("chapter-01-connection-ceremony");
    if (!fragment?.conditions || !ceremony?.actions)
      throw new Error("Missing ceremony");
    expect(
      applyActions(progress, [{ kind: "fragment", id: "connection" }], story)
        .progress.collectedFragments,
    ).toEqual([]);
    progress.completedEvents = fragment.conditions.map(({ id }) => id);
    progress.completedObjectives = ["read-first-conversation"];
    if (legacy) progress.collectedFragments = ["connection"];
    const first = applyActions(progress, ceremony.actions, story);
    expect(first.fragmentId).toBe(legacy ? undefined : "connection");
    expect(first.progress.collectedFragments).toEqual(["connection"]);
    expect(
      resolveCheckpoint(first.progress, "chapter-01-connection", story),
    ).toBeDefined();
    expect(
      applyActions(first.progress, ceremony.actions, story).progress,
    ).toEqual(first.progress);
  },
);

it("completes chapter I without opening the planned chapter or completing the game", () => {
  const story = productionStory;
  const progress = initialProgress(story);
  const end = story.cinematics.get("chapter-01-ending");
  const allEvents = story.chapters.get("chapter-01")?.events ?? [];
  progress.completedEvents = allEvents.filter(
    (id) => id !== "chapter-01-completed",
  );
  progress.collectedFragments = ["connection"];
  expect(
    resolveCheckpoint(progress, "chapter-01-completed", story),
  ).toBeUndefined();
  const result = applyActions(progress, end?.actions ?? [], story);
  expect(result.progress.completedChapters).toEqual(["chapter-01"]);
  expect(result.progress.unlockedChapters).toEqual(["chapter-01"]);
  expect(result.progress.gameCompleted).toBe(false);
  expect(
    resolveCheckpoint(result.progress, "chapter-01-completed", story),
  ).toBeDefined();
});
