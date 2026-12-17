import { applyActions, meets } from "../game/progress.ts";
import type { Progress } from "../game/progress.ts";
import type { Action, Dialogue, StoryCatalog } from "../game/story.ts";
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
  private provisional: HTMLElement;
  private history: HTMLElement;
  private header: HTMLElement;
  private platform: HTMLElement;
  private separator: HTMLElement;
  private readOnly = false;
  private dismissButton: HTMLButtonElement;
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
    private readonly catalog: () => StoryCatalog,
    private readonly finished: (
      progress: Progress,
      actions: Action[],
      cinematicId?: string,
    ) => void,
    private readonly onError: () => void,
    private readonly onMessage: (node: Dialogue) => void,
  ) {
    this.modal = element(root, "#dialogue");
    this.line = element(root, "#line");
    this.speaker = element(root, "#speaker");
    this.advanceButton = element(root, "#advance");
    this.choices = element(root, "#choices");
    this.portrait = element(root, "#portrait");
    this.provisional = element(root, "#provisional");
    this.history = element(root, "#chat-history");
    this.header = element(root, "#chat-header");
    this.platform = element(root, "#chat-platform");
    this.separator = element(root, "#chat-separator");
    this.dismissButton = element(root, "#dismiss-notification");
    this.advanceButton.onclick = () => this.advance();
    this.dismissButton.onclick = () => this.dismissNotification();
    this.modal.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.dismissNotification();
    });
  }

  start(
    id: string,
    progress: Progress,
    trailing: Action[] = [],
    readOnly = false,
  ) {
    const node = this.catalog().dialogues.get(id);
    if (!node || !meets(progress, node.conditions) || this.modal.open)
      return false;
    this.draft = structuredClone(progress);
    this.actions = [];
    this.trailing = trailing;
    this.readOnly = readOnly;
    this.modal.showModal();
    this.show(node);
    return true;
  }

  private show(node: Dialogue) {
    this.node = node;
    const chat = node.presentation === "chat";
    this.modal.dataset.presentation = node.presentation ?? "dialogue";
    this.modal.dataset.messageSide = node.messageSide ?? "";
    this.dismissButton.hidden = node.presentation !== "notification";
    this.provisional.hidden = !node.provisional && !node.editorialSource;
    this.provisional.textContent =
      node.editorialSource === "recreation"
        ? "Recreación narrativa"
        : node.editorialSource === "authorized-original"
          ? "Mensaje original autorizado"
          : node.editorialSource === "placeholder"
            ? "Texto provisional"
            : node.editorialSource === "cinematic"
              ? "Texto cinematográfico"
              : "Texto provisional";
    this.header.hidden = !chat;
    this.platform.textContent =
      node.platform === "instagram"
        ? "Instagram"
        : node.platform === "whatsapp"
          ? "WhatsApp"
          : "";
    this.separator.textContent = node.separator ?? "";
    this.separator.hidden = !chat || !node.separator;
    this.modal.dataset.platform = node.platform ?? "";
    if (chat) this.onMessage(node);
    this.history.hidden = !chat || !this.history.childElementCount;
    if (chat) this.history.scrollTop = this.history.scrollHeight;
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
    if (this.settings().reducedMotion || node.presentation === "notification") {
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
    this.advanceButton.textContent =
      node.presentation === "notification"
        ? "Abrir mensaje"
        : node.presentation === "chat" && !node.nextId
          ? node.cinematicId && !this.readOnly
            ? "Ver videollamada"
            : "Cerrar conversación"
          : "Continuar ▾";
    for (const choice of options) {
      const button = document.createElement("button");
      button.textContent = choice.label;
      button.onclick = () => {
        if (choice.readOnly) this.readOnly = true;
        if (!this.readOnly) progress.choices[node.id] = choice.id;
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
    const actions = this.readOnly ? [] : (node.actions ?? []);
    this.actions.push(...actions);
    const next = nextId && this.catalog().dialogues.get(nextId);
    if (
      next &&
      meets(
        applyActions(progress, this.actions, this.catalog()).progress,
        next.conditions,
      )
    ) {
      if (node.presentation === "chat" && next.presentation === "chat") {
        if (node.separator) {
          const separator = document.createElement("li");
          separator.className = "chat-divider";
          separator.textContent = node.separator;
          this.history.append(separator);
        }
        const message = document.createElement("li");
        const speaker = document.createElement("strong");
        speaker.textContent = node.name;
        message.dataset.messageSide = node.messageSide ?? "";
        message.append(speaker, document.createTextNode(node.text));
        this.history.append(message);
      }
      this.show(next);
      return;
    }
    const actionsToCommit = this.readOnly
      ? []
      : [...this.actions, ...this.trailing];
    const cinematicId = this.readOnly ? undefined : node.cinematicId;
    this.cancel();
    this.finished(progress, actionsToCommit, cinematicId);
  }

  dismissNotification() {
    if (this.node?.presentation === "notification") this.cancel();
  }

  cancel() {
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.token++;
    this.node = undefined;
    this.draft = undefined;
    this.history.replaceChildren();
    this.portrait.replaceChildren();
    if (this.modal.open) this.modal.close();
  }
}
