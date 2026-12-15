import source from "./prototype.json" with { type: "json" };
import type { Direction, Expression, Outfit } from "./catalog.ts";

export type Condition = {
  kind:
    "fragment" | "event" | "objective" | "item" | "flag" | "chapter" | "choice";
  id: string;
  value?: string;
  absent?: boolean;
};
export type Action = {
  kind:
    | "fragment"
    | "event"
    | "objective"
    | "item"
    | "flag"
    | "unlock"
    | "complete-chapter"
    | "advance-chapter"
    | "finish"
    | "checkpoint"
    | "transition"
    | "dialogue"
    | "cinematic";
  id: string;
  repeatId?: string;
};
export type Point = { x: number; y: number };
export type Solid = Point & { width: number; height: number; style?: "npc" };
export const footSize = { width: 20, height: 10 };
export type Interaction = Point & {
  id: string;
  kind:
    "npc" | "item" | "fragment" | "checkpoint" | "door" | "trigger" | "memory";
  label: string;
  radius: number;
  facing?: boolean;
  conditions?: Condition[];
  action: Action;
};
export type Chapter = {
  id: string;
  title: string;
  order: number;
  sceneId: string;
  outfitId: Outfit;
  initialCheckpointId: string;
  objectives: string[];
  dialogues: string[];
  fragments: string[];
  events: string[];
  conditions?: Condition[];
  nextChapterId?: string;
};
export type SceneDefinition = {
  id: string;
  title: string;
  width: number;
  height: number;
  solids: Solid[];
  interactions: Interaction[];
};
export type Checkpoint = {
  id: string;
  sceneId: string;
  chapterId: string;
  outfitId?: Outfit;
  spawn: Point & { direction: Direction };
  conditions?: Condition[];
  entryActions?: Action[];
};
export type Dialogue = {
  id: string;
  speaker: string;
  name: string;
  text: string;
  expression?: Expression;
  outfitId?: Outfit;
  speed: number;
  nextId?: string;
  conditions?: Condition[];
  actions?: Action[];
  choices?: {
    id: string;
    label: string;
    nextId?: string;
    conditions?: Condition[];
  }[];
};
export type Fragment = {
  id: string;
  name: string;
  description: string;
  chapterId: string;
  actions: Action[];
};
export type Cinematic = { id: string; dialogueId: string; actions?: Action[] };
export type StorySource = {
  initialChapterId: string;
  chapters: Chapter[];
  scenes: SceneDefinition[];
  checkpoints: Checkpoint[];
  dialogues: Dialogue[];
  fragments: Fragment[];
  cinematics: Cinematic[];
};
// JSON imports widen string literals. The catalog below checks the reference graph at startup.
const data = source as StorySource;

function index<T extends { id: string }>(items: T[]) {
  const result = new Map(items.map((item) => [item.id, item]));
  if (result.size !== items.length)
    throw new Error("Identificador narrativo duplicado.");
  return result;
}

export const story = {
  chapters: index(data.chapters),
  scenes: index(data.scenes),
  checkpoints: index(data.checkpoints),
  fragments: index(data.fragments),
  dialogues: index(data.dialogues),
  cinematics: index(data.cinematics),
  items: new Set(
    data.scenes.flatMap((scene) =>
      scene.interactions
        .filter((entry) => entry.kind === "item")
        .map((entry) => entry.id),
    ),
  ),
  events: new Set(data.chapters.flatMap((chapter) => chapter.events)),
  objectives: new Set(data.chapters.flatMap((chapter) => chapter.objectives)),
  initialChapterId: data.initialChapterId,
};

export function safeSpawn(scene: SceneDefinition, spawn: Point) {
  const left = spawn.x - footSize.width / 2;
  const right = left + footSize.width;
  const bottom = spawn.y;
  const top = bottom - footSize.height;
  return (
    left >= 0 &&
    right <= scene.width &&
    top >= 0 &&
    bottom <= scene.height &&
    !scene.solids.some(
      (solid) =>
        left < solid.x + solid.width &&
        right > solid.x &&
        top < solid.y + solid.height &&
        bottom > solid.y,
    )
  );
}

export function validateStory() {
  const initialChapter = story.chapters.get(story.initialChapterId);
  if (!initialChapter) throw new Error("Falta el capítulo inicial.");
  index(data.scenes.flatMap((scene) => scene.interactions));
  for (const chapter of story.chapters.values()) {
    if (
      !story.scenes.has(chapter.sceneId) ||
      story.checkpoints.get(chapter.initialCheckpointId)?.chapterId !==
        chapter.id ||
      chapter.fragments.some(
        (id) => story.fragments.get(id)?.chapterId !== chapter.id,
      ) ||
      chapter.dialogues.some((id) => !story.dialogues.has(id)) ||
      (chapter.nextChapterId && !story.chapters.has(chapter.nextChapterId))
    )
      throw new Error(`Capítulo inválido: ${chapter.id}`);
  }
  for (const checkpoint of story.checkpoints.values()) {
    const scene = story.scenes.get(checkpoint.sceneId);
    if (
      !story.chapters.has(checkpoint.chapterId) ||
      !scene ||
      !safeSpawn(scene, checkpoint.spawn)
    ) {
      throw new Error(`Checkpoint inválido: ${checkpoint.id}`);
    }
  }
  const targets = {
    item: story.items,
    event: story.events,
    objective: story.objectives,
    fragment: story.fragments,
    unlock: story.chapters,
    "complete-chapter": story.chapters,
    "advance-chapter": story.chapters,
    checkpoint: story.checkpoints,
    transition: story.checkpoints,
    dialogue: story.dialogues,
    cinematic: story.cinematics,
  };
  const actions = [
    ...data.scenes.flatMap((scene) =>
      scene.interactions.map((entry) => entry.action),
    ),
    ...data.fragments.flatMap((entry) => entry.actions),
    ...data.dialogues.flatMap((entry) => entry.actions ?? []),
    ...data.cinematics.flatMap((entry) => entry.actions ?? []),
    ...data.checkpoints.flatMap((entry) => entry.entryActions ?? []),
  ];
  for (const action of actions) {
    if (
      action.kind !== "flag" &&
      action.kind !== "finish" &&
      !targets[action.kind]?.has(action.id)
    ) {
      throw new Error(`Acción narrativa inválida: ${action.id}`);
    }
    if (action.repeatId && !story.dialogues.has(action.repeatId))
      throw new Error(`Diálogo inválido: ${action.repeatId}`);
  }
  for (const dialogue of data.dialogues) {
    const nextIds = [
      dialogue.nextId,
      ...(dialogue.choices ?? []).map((choice) => choice.nextId),
    ];
    if (nextIds.some((id) => id && !story.dialogues.has(id)))
      throw new Error(`Destino de diálogo inválido: ${dialogue.id}`);
  }
  for (const cinematic of data.cinematics) {
    if (!story.dialogues.has(cinematic.dialogueId))
      throw new Error(`Cinemática inválida: ${cinematic.id}`);
  }
  return initialChapter;
}
