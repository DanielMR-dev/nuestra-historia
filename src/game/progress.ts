import { directions, member, outfits, record, validId } from "./catalog.ts";
import type { Direction, Outfit } from "./catalog.ts";
import { safeSpawn, story as prototypeStory } from "./story.ts";
import type {
  Action,
  Checkpoint,
  Condition,
  Interaction,
  Point,
  StoryCatalog,
} from "./story.ts";

export interface Progress {
  chapterId: string;
  sceneId: string;
  checkpointId: string;
  player: { characterId: "paulina"; outfitId: Outfit; direction: Direction };
  collectedFragments: string[];
  completedChapters: string[];
  unlockedChapters: string[];
  completedObjectives: string[];
  completedEvents: string[];
  collectedItems: string[];
  narrativeFlags: Record<string, boolean>;
  choices: Record<string, string>;
  gameCompleted: boolean;
}

export function initialProgress(story = prototypeStory): Progress {
  const initialChapter = story.chapters.get(story.initialChapterId);
  const checkpoint =
    initialChapter && story.checkpoints.get(initialChapter.initialCheckpointId);
  if (!initialChapter || !checkpoint)
    throw new Error("Falta el punto de guardado inicial.");
  return {
    chapterId: initialChapter.id,
    sceneId: checkpoint.sceneId,
    checkpointId: checkpoint.id,
    player: {
      characterId: "paulina",
      outfitId: checkpoint.outfitId ?? initialChapter.outfitId,
      direction: checkpoint.spawn.direction,
    },
    collectedFragments: [],
    completedChapters: [],
    unlockedChapters: [initialChapter.id],
    completedObjectives: [],
    completedEvents: [],
    collectedItems: [],
    narrativeFlags: {},
    choices: {},
    gameCompleted: false,
  };
}

export function meets(
  progress: Progress,
  conditions: readonly Condition[] = [],
): boolean {
  return conditions.every(({ kind, id, value, absent }) => {
    const collections = {
      fragment: progress.collectedFragments,
      event: progress.completedEvents,
      objective: progress.completedObjectives,
      item: progress.collectedItems,
      chapter: progress.unlockedChapters,
      "completed-chapter": progress.completedChapters,
    };
    let matched: boolean;
    if (kind === "flag")
      matched =
        Object.hasOwn(progress.narrativeFlags, id) &&
        progress.narrativeFlags[id] === true;
    else if (kind === "choice")
      matched =
        Object.hasOwn(progress.choices, id) &&
        (value === undefined || progress.choices[id] === value);
    else matched = collections[kind].includes(id);
    return absent ? !matched : matched;
  });
}

export function resolveCheckpoint(
  progress: Progress,
  id: string,
  story = prototypeStory,
): Checkpoint | undefined {
  const checkpoint = story.checkpoints.get(id);
  const scene = checkpoint && story.scenes.get(checkpoint.sceneId);
  const chapter = checkpoint && story.chapters.get(checkpoint.chapterId);
  if (
    !checkpoint ||
    !scene ||
    !chapter ||
    !progress.unlockedChapters.includes(chapter.id) ||
    !safeSpawn(scene, checkpoint.spawn) ||
    !meets(progress, chapter.conditions) ||
    !meets(progress, checkpoint.conditions)
  )
    return;
  return checkpoint;
}

export function atCheckpoint(
  progress: Progress,
  checkpoint: Checkpoint,
  outfit: Outfit,
  story = prototypeStory,
): Progress {
  const prior = {
    ...progress,
    chapterId: checkpoint.chapterId,
    sceneId: checkpoint.sceneId,
    checkpointId: checkpoint.id,
  };
  const chapterOutfit =
    checkpoint.chapterId === progress.chapterId
      ? outfit
      : (story.chapters.get(checkpoint.chapterId)?.outfitId ?? outfit);
  return {
    ...prior,
    player: {
      ...progress.player,
      outfitId: checkpoint.outfitId ?? chapterOutfit,
      direction: checkpoint.spawn.direction,
    },
  };
}

function ids(
  value: unknown,
  known: { has(id: string): boolean },
): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((id: unknown) => validId(id) && known.has(id)) &&
    new Set(value).size === value.length
  );
}

export function isProgress(
  value: unknown,
  story: StoryCatalog = prototypeStory,
): value is Progress {
  if (
    !record(value) ||
    !record(value.player) ||
    value.player.characterId !== "paulina" ||
    !member(outfits, value.player.outfitId) ||
    !member(directions, value.player.direction) ||
    !validId(value.chapterId) ||
    !validId(value.sceneId) ||
    !validId(value.checkpointId) ||
    !ids(value.collectedFragments, story.fragments) ||
    !ids(value.completedChapters, story.chapters) ||
    !ids(value.unlockedChapters, story.chapters) ||
    !ids(value.completedObjectives, story.objectives) ||
    !ids(value.completedEvents, story.events) ||
    !ids(value.collectedItems, story.items) ||
    !record(value.narrativeFlags) ||
    !Object.entries(value.narrativeFlags).every(
      ([id, flag]) => validId(id) && typeof flag === "boolean",
    ) ||
    !record(value.choices) ||
    !Object.entries(value.choices).every(([id, choice]) =>
      story.dialogues.get(id)?.choices?.some((entry) => entry.id === choice),
    ) ||
    typeof value.gameCompleted !== "boolean"
  )
    return false;
  const progress = value as unknown as Progress;
  const checkpoint = resolveCheckpoint(progress, progress.checkpointId, story);
  return (
    !!checkpoint &&
    checkpoint.chapterId === progress.chapterId &&
    checkpoint.sceneId === progress.sceneId &&
    (!checkpoint.outfitId ||
      checkpoint.outfitId === progress.player.outfitId) &&
    progress.completedChapters.every((id) =>
      progress.unlockedChapters.includes(id),
    )
  );
}

function addOnce(values: string[], value: string) {
  if (!values.includes(value)) values.push(value);
}
export interface ActionResult {
  progress: Progress;
  checkpointId?: string;
  transition?: boolean;
  fragmentId?: string;
}
export function applyActions(
  progress: Progress,
  actions: readonly Action[],
  story = prototypeStory,
): ActionResult {
  const result: ActionResult = { progress: structuredClone(progress) };
  const state = result.progress;
  const apply = (action: Action) => {
    switch (action.kind) {
      case "fragment": {
        const fragment = story.fragments.get(action.id);
        if (
          !fragment ||
          state.collectedFragments.includes(fragment.id) ||
          !meets(state, fragment.conditions)
        )
          break;
        result.fragmentId = fragment.id;
        state.collectedFragments.push(fragment.id);
        fragment.actions.forEach(apply);
        break;
      }
      case "event":
        addOnce(state.completedEvents, action.id);
        break;
      case "item":
        addOnce(state.collectedItems, action.id);
        break;
      case "objective":
        addOnce(state.completedObjectives, action.id);
        break;
      case "unlock":
        addOnce(state.unlockedChapters, action.id);
        break;
      case "complete-chapter":
        addOnce(state.completedChapters, action.id);
        break;
      case "advance-chapter": {
        const nextId = story.chapters.get(action.id)?.nextChapterId;
        const next = nextId && story.chapters.get(nextId);
        if (
          action.id === state.chapterId &&
          state.completedChapters.includes(action.id) &&
          next &&
          meets(state, next.conditions)
        ) {
          addOnce(state.unlockedChapters, next.id);
          result.checkpointId = next.initialCheckpointId;
          result.transition = true;
        }
        break;
      }
      case "flag":
        state.narrativeFlags[action.id] = true;
        break;
      case "finish":
        state.gameCompleted = true;
        break;
      case "checkpoint":
      case "transition":
        result.checkpointId = action.id;
        result.transition = action.kind === "transition";
        break;
    }
  };
  actions.forEach(apply);
  return result;
}

const facingVectors = {
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0],
} as const;

export function available(entry: Interaction, progress: Progress): boolean {
  return (
    meets(progress, entry.conditions) &&
    !(
      entry.kind === "fragment" &&
      progress.collectedFragments.includes(entry.id)
    ) &&
    !(entry.kind === "item" && progress.collectedItems.includes(entry.id))
  );
}

export function nearestInteraction(
  entries: readonly Interaction[],
  progress: Progress,
  position: Point,
  direction: Direction,
  triggers = false,
) {
  let nearest: Interaction | undefined;
  let distance = Infinity;
  const [dx, dy] = facingVectors[direction];
  for (const entry of entries) {
    if ((entry.kind === "trigger") !== triggers || !available(entry, progress))
      continue;
    const x = entry.x - position.x;
    const y = entry.y - position.y;
    const squared = x * x + y * y;
    if (squared > entry.radius ** 2 || (entry.facing && x * dx + y * dy < 0))
      continue;
    if (
      !nearest ||
      squared < distance ||
      (squared === distance && entry.id < nearest.id)
    ) {
      nearest = entry;
      distance = squared;
    }
  }
  return nearest;
}

export function movement(
  x: number,
  y: number,
  direction: Direction,
  speed: number,
) {
  if (!x && !y) return { x: 0, y: 0, direction };
  const horizontal = x < 0 ? "left" : "right";
  const vertical = y < 0 ? "up" : "down";
  const nextDirection =
    x && y && (direction === horizontal || direction === vertical)
      ? direction
      : y
        ? vertical
        : horizontal;
  const scale = speed / Math.hypot(x, y);
  return { x: x * scale, y: y * scale, direction: nextDirection };
}
