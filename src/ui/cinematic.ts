import { runSequence } from "../game/cinematic.ts";
import type {
  CinematicCard,
  CinematicSequence,
  VisitStep,
} from "../game/story.ts";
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

  constructor(
    root: HTMLElement,
    private readonly reducedMotion: () => boolean,
    private readonly loadPicture: (
      sceneId: string,
    ) => Promise<HTMLImageElement>,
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
      this.modal.dataset.motion = "off";
      this.transition?.cancel();
      this.motion.hidden = true;
      this.next.focus({ preventScroll: true });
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
    this.skip.hidden = !sequence.allowSkip;
    this.motion.hidden = this.reducedMotion();
    this.modal.dataset.motion = this.motion.hidden ? "off" : "on";
    try {
      return await runSequence(
        sequence,
        async (step) => {
          if (step.kind === "text")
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
      this.picture.replaceChildren();
      this.picture.hidden = true;
      if (this.modal.open) this.modal.close();
    }
  }

  private async present(step: CinematicCard, signal: AbortSignal) {
    this.modal.dataset.theme = step.theme ?? "night";
    this.title.textContent = step.title;
    this.text.textContent = step.text ?? "";
    this.text.hidden = !step.text;
    this.next.textContent = step.label ?? "Continuar";
    this.picture.replaceChildren();
    this.picture.hidden = true;
    if (step.sceneId) {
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

  advance() {
    this.finish?.("advance");
  }

  cancel() {
    this.controller?.abort();
    this.finish?.("cancel");
  }
}
