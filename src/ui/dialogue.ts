import { applyActions, meets } from "../game/progress.ts";
import type { Progress } from "../game/progress.ts";
import { story } from "../game/story.ts";
import type { Action, Dialogue } from "../game/story.ts";
import type { Settings } from "../game/save.ts";
import type { AssetManager } from "../game/assets.ts";
import type { Outfit } from "../game/catalog.ts";
import { element, expressionLabels, showPortrait } from "./interface.ts";

export class DialogueView {
  readonly modal: HTMLDialogElement;
  private line: HTMLElement;
  private speaker: HTMLElement;
  private advanceButton: HTMLButtonElement;
  private choices: HTMLElement;
  private portrait: HTMLElement;
  private node?: Dialogue;
  private draft?: Progress;
  private timer?: number;
  private token = 0;
  private actions: Action[] = [];
  private trailing: Action[] = [];
  private chars: string[] = [];

  constructor(
    root: HTMLElement,
    private readonly assets: AssetManager,
    private readonly settings: () => Settings,
    private readonly outfit: () => Outfit,
    private readonly finished: (progress: Progress, actions: Action[]) => void,
    private readonly onError: () => void,
  ) {
    this.modal = element(root, "#dialogue");
    this.line = element(root, "#line");
    this.speaker = element(root, "#speaker");
    this.advanceButton = element(root, "#advance");
    this.choices = element(root, "#choices");
    this.portrait = element(root, "#portrait");
    this.advanceButton.onclick = () => this.advance();
    this.modal.addEventListener("cancel", (event) => event.preventDefault());
  }

  start(id: string, progress: Progress, trailing: Action[] = []) {
    const node = story.dialogues.get(id);
    if (!node || !meets(progress, node.conditions) || this.modal.open)
      return false;
    this.draft = structuredClone(progress);
    this.actions = [];
    this.trailing = trailing;
    this.modal.showModal();
    this.show(node);
    return true;
  }

  private show(node: Dialogue) {
    this.node = node;
    const token = ++this.token;
    this.choices.replaceChildren();
    this.advanceButton.hidden = false;
    this.advanceButton.textContent = "Mostrar texto";
    this.advanceButton.focus({ preventScroll: true });
    this.speaker.textContent = node.name;
    this.portrait.replaceChildren();
    if (node.expression) {
      const { expression } = node;
      void this.assets
        .portrait(node.outfitId ?? this.outfit(), expression, node.speaker)
        .then((asset) => {
          if (this.token === token)
            showPortrait(
              this.portrait,
              asset,
              `${node.name} · ${expressionLabels[expression]}`,
            );
        })
        .catch(() => {
          if (this.token === token) this.onError();
        });
    }
    this.chars = Array.from(node.text);
    this.line.textContent = "";
    let count = 0;
    window.clearInterval(this.timer);
    if (this.settings().reducedMotion) {
      this.reveal();
      return;
    }
    this.timer = window.setInterval(
      () => {
        this.line.textContent = this.chars.slice(0, ++count).join("");
        if (count >= this.chars.length) this.reveal();
      },
      Math.max(8, node.speed / this.settings().textSpeed),
    );
  }

  advance() {
    if (!this.node || !this.draft) return;
    if (this.timer !== undefined) {
      this.reveal();
      return;
    }
    if (!this.choices.childElementCount) this.next(this.node.nextId);
  }

  private reveal() {
    window.clearInterval(this.timer);
    this.timer = undefined;
    const node = this.node;
    const progress = this.draft;
    if (!node || !progress) return;
    this.line.textContent = node.text;
    const options =
      node.choices?.filter((choice) => meets(progress, choice.conditions)) ??
      [];
    this.advanceButton.hidden = options.length > 0;
    this.advanceButton.textContent = "Continuar ▾";
    for (const choice of options) {
      const button = document.createElement("button");
      button.textContent = choice.label;
      button.onclick = () => {
        progress.choices[node.id] = choice.id;
        this.next(choice.nextId);
      };
      this.choices.append(button);
    }
    if (options.length) this.choices.querySelector("button")?.focus();
  }

  private next(nextId?: string) {
    const node = this.node;
    const progress = this.draft;
    if (!node || !progress) return;
    const actions = node.actions ?? [];
    this.actions.push(...actions);
    const next = nextId && story.dialogues.get(nextId);
    if (
      next &&
      meets(applyActions(progress, this.actions).progress, next.conditions)
    ) {
      this.show(next);
      return;
    }
    this.cancel();
    this.finished(progress, [...this.actions, ...this.trailing]);
  }

  cancel() {
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.token++;
    this.node = undefined;
    this.draft = undefined;
    this.portrait.replaceChildren();
    if (this.modal.open) this.modal.close();
  }
}
