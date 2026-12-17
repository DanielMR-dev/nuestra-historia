import prototype from "./prototype.json" with { type: "json" };
import production from "./production.json" with { type: "json" };
import type { AudioProfileId } from "./audio-profiles.ts";
import type { Direction, Expression, Outfit } from "./catalog.ts";

export type Condition = {
  kind:
    | "fragment"
    | "event"
    | "objective"
    | "item"
    | "flag"
    | "chapter"
    | "completed-chapter"
    | "choice";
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
    | "cinematic"
    | "end-visit";
  id: string;
  repeatId?: string;
};
export type Point = { x: number; y: number };
export type Solid = Point & {
  id?: string;
  width: number;
  height: number;
  style?: "npc";
};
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
  routes?: { conditions: Condition[]; action: Action; label?: string }[];
};
export type Chapter = {
  id: string;
  title: string;
  order: number;
  sceneId: string;
  outfitId: Outfit;
  initialCheckpointId: string;
  completionCheckpointId?: string;
  completionSummaryId?: string;
  introId?: string;
  objectives: string[];
  dialogues: string[];
  fragments: string[];
  events: string[];
  conditions?: Condition[];
  nextChapterId?: string;
};
export type SceneImage = { path: string; width: number; height: number };
export type AmbientLight = Point & {
  kind: "glow" | "star";
  width: number;
  height: number;
  color: string;
  alpha: number;
  period: number;
};
export type SceneDefinition = {
  id: string;
  title: string;
  width: number;
  height: number;
  background?: SceneImage;
  phone?: Point & {
    interactionId: string;
    notificationId: string;
    historyId?: string;
    delay: number;
  };
  layers?: (SceneImage & Point & { depth: number })[];
  environment?: {
    backgroundColor?: string;
    music?: "prototype" | "off";
    audioProfile?: AudioProfileId;
    lights?: AmbientLight[];
  };
  hints?: { conditions: Condition[]; text: string }[];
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
  presentation?: "notification" | "chat";
  messageSide?: "incoming" | "outgoing";
  platform?: "instagram" | "whatsapp";
  editorialSource?:
    "recreation" | "authorized-original" | "placeholder" | "cinematic";
  separator?: string;
  cinematicId?: string;
  audioProfile?: AudioProfileId;
  provisional?: boolean;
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
    readOnly?: boolean;
    conditions?: Condition[];
  }[];
};
export type Fragment = {
  id: string;
  name: string;
  description: string;
  chapterId: string;
  artwork?: SceneImage;
  conditions?: Condition[];
  actions: Action[];
};
export type CinematicCard = {
  title: string;
  text?: string;
  label?: string;
  theme?: "night" | "memory" | "ending";
} & (
  | { kind: "text"; sceneId?: string }
  | { kind: "call"; expression: Expression }
  | { kind: "fragment"; fragmentId: string }
);
export type VisitStep = {
  kind: "visit";
  sceneId: string;
  spawn: Checkpoint["spawn"];
  outfitId: Outfit;
  exitInteractionId: string;
};
export type CinematicStep = CinematicCard | VisitStep;
export type Cinematic = {
  id: string;
  actions?: Action[];
  audioProfile?: AudioProfileId;
} & ({ dialogueId: string } | { steps: CinematicStep[]; allowSkip?: boolean });
export type CinematicSequence = Extract<Cinematic, { steps: CinematicStep[] }>;
export type StorySource = {
  initialChapterId: string;
  plannedChapters?: Pick<Chapter, "id" | "title">[];
  chapters: Chapter[];
  scenes: SceneDefinition[];
  checkpoints: Checkpoint[];
  dialogues: Dialogue[];
  fragments: Fragment[];
  cinematics: Cinematic[];
};
function index<T extends { id: string }>(items: T[]) {
  const result = new Map(items.map((item) => [item.id, item]));
  if (result.size !== items.length)
    throw new Error("Identificador narrativo duplicado.");
  return result;
}

export function createStory(data: StorySource) {
  const story = {
    chapters: index(data.chapters),
    plannedChapters: index(data.plannedChapters ?? []),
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
  validateStory(story);
  return story;
}

export type StoryCatalog = ReturnType<typeof createStory>;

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

function validateStory(story: StoryCatalog) {
  const initialChapter = story.chapters.get(story.initialChapterId);
  if (!initialChapter) throw new Error("Falta el capítulo inicial.");
  const scenes = Array.from(story.scenes.values());
  index(scenes.flatMap((scene) => scene.interactions));
  for (const scene of scenes) {
    const { background, phone } = scene;
    if (
      phone &&
      (!scene.interactions.some((entry) => entry.id === phone.interactionId) ||
        (phone.historyId && !story.dialogues.has(phone.historyId)) ||
        story.dialogues.get(phone.notificationId)?.presentation !==
          "notification" ||
        !Number.isFinite(phone.delay) ||
        phone.delay < 0)
    )
      throw new Error(`Notificación inválida: ${scene.id}`);
    if (
      background &&
      (background.width !== scene.width || background.height !== scene.height)
    )
      throw new Error(
        `El fondo debe coincidir con las dimensiones de la escena: ${scene.id}`,
      );
  }
  for (const id of story.plannedChapters.keys()) {
    if (story.chapters.has(id)) throw new Error(`Capítulo duplicado: ${id}`);
  }
  for (const chapter of story.chapters.values()) {
    if (
      !story.scenes.has(chapter.sceneId) ||
      (chapter.introId &&
        !("steps" in (story.cinematics.get(chapter.introId) ?? {}))) ||
      story.checkpoints.get(chapter.initialCheckpointId)?.chapterId !==
        chapter.id ||
      story.checkpoints.get(chapter.initialCheckpointId)?.sceneId !==
        chapter.sceneId ||
      (chapter.completionSummaryId &&
        !(
          "steps" in (story.cinematics.get(chapter.completionSummaryId) ?? {})
        )) ||
      (chapter.completionCheckpointId &&
        story.checkpoints.get(chapter.completionCheckpointId)?.chapterId !==
          chapter.id) ||
      chapter.fragments.some(
        (id) => story.fragments.get(id)?.chapterId !== chapter.id,
      ) ||
      chapter.dialogues.some((id) => !story.dialogues.has(id)) ||
      (chapter.nextChapterId &&
        !story.chapters.has(chapter.nextChapterId) &&
        !story.plannedChapters.has(chapter.nextChapterId))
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
    "end-visit": story.cinematics,
  };
  const actions = [
    ...scenes.flatMap((scene) =>
      scene.interactions.flatMap((entry) => [
        entry.action,
        ...(entry.routes ?? []).map((route) => route.action),
      ]),
    ),
    ...Array.from(story.fragments.values()).flatMap((entry) => entry.actions),
    ...Array.from(story.dialogues.values()).flatMap(
      (entry) => entry.actions ?? [],
    ),
    ...Array.from(story.cinematics.values()).flatMap(
      (entry) => entry.actions ?? [],
    ),
    ...Array.from(story.checkpoints.values()).flatMap(
      (entry) => entry.entryActions ?? [],
    ),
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
  const conditions = [
    ...Array.from(story.fragments.values()).flatMap(
      (fragment) => fragment.conditions ?? [],
    ),
    ...Array.from(story.chapters.values()).flatMap(
      (entry) => entry.conditions ?? [],
    ),
    ...Array.from(story.checkpoints.values()).flatMap(
      (entry) => entry.conditions ?? [],
    ),
    ...scenes.flatMap((scene) => [
      ...(scene.hints ?? []).flatMap((hint) => hint.conditions),
      ...scene.interactions.flatMap((entry) => [
        ...(entry.conditions ?? []),
        ...(entry.routes ?? []).flatMap((route) => route.conditions),
      ]),
    ]),
    ...Array.from(story.dialogues.values()).flatMap((entry) => [
      ...(entry.conditions ?? []),
      ...(entry.choices ?? []).flatMap((choice) => choice.conditions ?? []),
    ]),
  ];
  const conditionTargets = {
    item: story.items,
    event: story.events,
    objective: story.objectives,
    fragment: story.fragments,
    chapter: story.chapters,
    "completed-chapter": story.chapters,
  };
  for (const condition of conditions) {
    if (condition.kind === "flag") continue;
    if (condition.kind === "choice") {
      const choices = story.dialogues.get(condition.id)?.choices;
      if (
        choices?.some(
          (choice) =>
            condition.value === undefined || choice.id === condition.value,
        )
      )
        continue;
    } else if (conditionTargets[condition.kind]?.has(condition.id)) continue;
    throw new Error(`Condición narrativa inválida: ${condition.id}`);
  }
  const dialogueNext = (dialogue: Dialogue) => [
    dialogue.nextId,
    ...(dialogue.choices ?? []).map((choice) => choice.nextId),
  ];
  for (const dialogue of story.dialogues.values()) {
    index(dialogue.choices ?? []);
    if (
      dialogue.cinematicId &&
      (!("steps" in (story.cinematics.get(dialogue.cinematicId) ?? {})) ||
        dialogue.nextId ||
        dialogue.choices?.length)
    )
      throw new Error(`Cierre de diálogo inválido: ${dialogue.id}`);
    const nextIds = dialogueNext(dialogue);
    if (nextIds.some((id) => id && !story.dialogues.has(id)))
      throw new Error(`Destino de diálogo inválido: ${dialogue.id}`);
  }
  validateAcyclic(story.dialogues, dialogueNext);
  validateAcyclic(story.chapters, (chapter) => [chapter.nextChapterId]);
  validateAcyclic(story.fragments, (fragment) =>
    fragment.actions
      .filter((action) => action.kind === "fragment")
      .map((action) => action.id),
  );
  for (const cinematic of story.cinematics.values()) {
    if (
      "steps" in cinematic
        ? !cinematic.steps.length
        : !story.dialogues.has(cinematic.dialogueId)
    )
      throw new Error(`Cinemática inválida: ${cinematic.id}`);
    if ("steps" in cinematic)
      for (const step of cinematic.steps) {
        if (
          step.kind === "text" &&
          step.sceneId &&
          !story.scenes.get(step.sceneId)?.background
        )
          throw new Error(`Imagen cinematográfica inválida: ${cinematic.id}`);
        if (step.kind === "fragment" && !story.fragments.has(step.fragmentId))
          throw new Error(
            `Fragmento cinematográfico inválido: ${cinematic.id}`,
          );
        if (step.kind !== "visit") continue;
        const scene = story.scenes.get(step.sceneId);
        const exit = scene?.interactions.find(
          (entry) => entry.id === step.exitInteractionId,
        );
        if (
          !scene ||
          !safeSpawn(scene, step.spawn) ||
          !exit ||
          !safeSpawn(scene, exit) ||
          exit.action.kind !== "end-visit" ||
          exit.action.id !== cinematic.id
        )
          throw new Error(`Visita inválida: ${cinematic.id}`);
      }
  }
}

function validateAcyclic<T>(
  nodes: ReadonlyMap<string, T>,
  next: (node: T) => (string | undefined)[],
) {
  const visited = new Set<string>();
  const active = new Set<string>();
  const visit = (id: string) => {
    if (active.has(id)) throw new Error(`Ciclo narrativo: ${id}`);
    const node = nodes.get(id);
    if (!node || visited.has(id)) return;
    active.add(id);
    for (const target of next(node)) if (target) visit(target);
    active.delete(id);
    visited.add(id);
  };
  for (const id of nodes.keys()) visit(id);
}

// JSON imports widen string literals. The catalog checks the reference graph at startup.
export const story = createStory(prototype as StorySource);
export const productionStory = createStory(production as StorySource);
