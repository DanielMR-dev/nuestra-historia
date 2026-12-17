import { runSequence } from "../game/cinematic.ts";
import type {
  CinematicCard,
  CinematicSequence,
  Fragment,
  VisitStep,
} from "../game/story.ts";
import type { AudioProfileId } from "../game/audio-profiles.ts";
import type { Portrait } from "../game/assets.ts";
import type { Expression } from "../game/catalog.ts";
import { renderVideoCall } from "./video-call.ts";
import { element } from "./interface.ts";

export class CinematicView {
  readonly modal: HTMLDialogElement;
  private readonly title: HTMLElement;
  private readonly text: HTMLElement;
  private readonly picture: HTMLElement;
  private readonly next: HTMLButtonElement;
  private readonly skip: HTMLButtonElement;
  private readonly motion: HTMLButtonElement;
  private finish?: (result: "advance" | "skip" | "cancel") => void;
  private controller?: AbortController;
  private transition?: Animation;
  private motionSkipped = false;

  constructor(
    root: HTMLElement,
    private readonly reducedMotion: () => boolean,
    private readonly loadPicture: (
      sceneId: string,
    ) => Promise<HTMLImageElement>,
    private readonly loadPortrait: (
      expression: Expression,
    ) => Promise<Portrait>,
    private readonly callCue: () => void,
    private readonly fragment: (id: string) => Fragment | undefined,
    private readonly fragmentPicture: (
      fragment: Fragment,
    ) => Promise<HTMLImageElement | undefined>,
    private readonly fragmentCue: () => void,
    private readonly setProfile: (
      profile?: AudioProfileId,
      sceneId?: string,
    ) => void,
  ) {
    this.modal = element(root, "#cinematic");
    this.title = element(root, "#cinematic-title");
    this.text = element(root, "#cinematic-text");
    this.next = element(root, "#cinematic-advance");
    this.picture = element(root, "#cinematic-picture");
    this.skip = element(root, "#cinematic-skip");
    this.motion = element(root, "#cinematic-motion");
    this.next.onclick = () => this.advance();
    this.skip.onclick = () => this.finish?.("skip");
    this.motion.onclick = () => {
      this.motionSkipped = true;
      this.updateMotion();
      this.focus();
    };
    this.modal.addEventListener("cancel", (event) => event.preventDefault());
  }

  get active() {
    return this.controller !== undefined;
  }

  async play(
    sequence: CinematicSequence,
    visit?: (step: VisitStep, signal: AbortSignal) => Promise<void>,
  ) {
    if (this.active) return;
    const controller = new AbortController();
    this.controller = controller;
    this.setProfile(sequence.audioProfile);
    this.skip.hidden = !sequence.allowSkip;
    this.motionSkipped = false;
    this.updateMotion();
    try {
      return await runSequence(
        sequence,
        async (step) => {
          if (!sequence.audioProfile)
            this.setProfile(
              undefined,
              step.kind === "text" || step.kind === "visit"
                ? step.sceneId
                : undefined,
            );
          if (step.kind !== "visit")
            return this.present(step, controller.signal);
          if (this.modal.open) this.modal.close();
          if (!visit) throw new Error("Falta el escenario temporal.");
          await visit(step, controller.signal);
          return "advance";
        },
        controller.signal,
      );
    } finally {
      this.finish = undefined;
      this.transition?.cancel();
      this.transition = undefined;
      this.controller = undefined;
      this.setProfile();
      this.picture.replaceChildren();
      this.picture.hidden = true;
      if (this.modal.open) this.modal.close();
    }
  }

  private async present(step: CinematicCard, signal: AbortSignal) {
    this.modal.dataset.theme =
      step.kind === "fragment" ? "fragment" : (step.theme ?? "night");
    this.title.textContent = step.title;
    this.text.textContent = step.text ?? "";
    this.text.hidden = !step.text;
    this.next.textContent = step.label ?? "Continuar";
    this.picture.replaceChildren();
    this.picture.hidden = true;
    if (step.kind === "text" && step.sceneId) {
      this.next.disabled = true;
      try {
        const image = await this.loadPicture(step.sceneId);
        if (signal.aborted) return "cancel" as const;
        image.alt = step.title;
        this.picture.replaceChildren(image);
        this.picture.hidden = false;
      } finally {
        this.next.disabled = false;
      }
    }
    if (step.kind === "fragment") {
      const fragment = this.fragment(step.fragmentId);
      if (!fragment) throw new Error("Fragmento desconocido.");
      const crystal = document.createElement("div");
      crystal.className = "fragment-crystal";
      const caption = document.createElement("figcaption");
      caption.textContent = fragment.description;
      this.title.textContent = fragment.name;
      this.picture.replaceChildren(crystal, caption);
      this.picture.hidden = false;
      this.fragmentCue();
      void this.fragmentPicture(fragment)
        .then((picture) => {
          if (!picture || signal.aborted || !this.picture.contains(crystal))
            return;
          picture.alt = `Cristal · ${fragment.name}`;
          crystal.append(picture);
        })
        .catch(() => undefined);
    }
    if (step.kind === "call") {
      renderVideoCall(this.picture, this.loadPortrait(step.expression), signal);
      this.picture.hidden = false;
      this.callCue();
    }
    if (!this.modal.open) this.modal.showModal();
    this.transition?.cancel();
    if (this.modal.dataset.motion === "on")
      this.transition = this.title.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 260,
        easing: "ease-out",
      });
    this.next.focus({ preventScroll: true });
    return new Promise<"advance" | "skip" | "cancel">((resolve) => {
      this.finish = (result) => {
        this.finish = undefined;
        resolve(result);
      };
    });
  }

  updateMotion() {
    this.motion.hidden = this.motionSkipped || this.reducedMotion();
    this.modal.dataset.motion = this.motion.hidden ? "off" : "on";
    if (this.motion.hidden) this.transition?.cancel();
  }

  focus() {
    this.next.focus({ preventScroll: true });
  }

  advance() {
    this.finish?.("advance");
  }

  cancel() {
    this.controller?.abort();
    this.finish?.("cancel");
  }
}
