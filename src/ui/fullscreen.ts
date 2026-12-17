import type { SaveStorage } from "../game/save.ts";
import { element } from "./interface.ts";

const hintKey = "nuestra-historia:ui:fullscreen-hint-seen";

export class FullscreenControls {
  private readonly button: HTMLButtonElement;
  private readonly buttons: HTMLButtonElement[];
  private readonly hint: HTMLElement;
  private readonly hintButton: HTMLButtonElement;
  private readonly events = new AbortController();
  private hintSeen = false;
  private hintTimer?: number;
  private pending = false;
  private failureReported = false;

  constructor(
    private readonly shell: HTMLElement,
    private readonly storage: Pick<SaveStorage, "getItem" | "setItem">,
    private readonly report: (message: string) => void,
    onChange: () => void,
  ) {
    this.button = element(shell, "#toggle-fullscreen");
    this.buttons = [
      this.button,
      ...shell.querySelectorAll<HTMLButtonElement>("[data-fullscreen]"),
    ];
    this.hint = element(shell, "#fullscreen-hint");
    this.hintButton = element(shell, "#dismiss-fullscreen-hint");
    const { signal } = this.events;
    for (const button of this.buttons)
      button.addEventListener("click", () => void this.toggle(), { signal });
    this.hintButton.addEventListener("click", () => this.hideHint(), {
      signal,
    });
    document.addEventListener(
      "fullscreenchange",
      () => {
        const wasActive = this.button.dataset.active === "true";
        this.syncButton();
        if (wasActive !== this.active) onChange();
      },
      { signal },
    );
    shell.addEventListener("fullscreenerror", () => this.reportFailure(), {
      signal,
    });
    // Some browsers handle Escape before dispatching a DOM event. If delivered
    // to the page, consume it before the game input or a modal can act on it.
    shell.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && this.active) this.exitFrom(event);
      },
      { capture: true, signal },
    );
    shell.addEventListener(
      "cancel",
      (event) => {
        if (this.active) this.exitFrom(event);
      },
      { capture: true, signal },
    );
    this.syncButton();
  }

  get active() {
    return document.fullscreenElement === this.shell;
  }

  private get supported() {
    return (
      document.fullscreenEnabled &&
      typeof this.shell.requestFullscreen === "function" &&
      typeof document.exitFullscreen === "function"
    );
  }

  private syncButton() {
    const active = this.active;
    const label = active ? "Salir de pantalla completa" : "Pantalla completa";
    for (const button of this.buttons) {
      button.hidden = !this.supported && !active;
      button.dataset.active = String(active);
      button.setAttribute("aria-label", label);
      button.title = label;
      element(button, "span").textContent = label;
    }
  }

  private async toggle() {
    if (this.pending || (!this.active && !this.supported)) return;
    this.pending = true;
    this.failureReported = false;
    try {
      if (this.active) await document.exitFullscreen();
      else await this.shell.requestFullscreen();
    } catch {
      this.reportFailure();
    } finally {
      this.pending = false;
    }
  }

  private exitFrom(event: Event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    void this.toggle();
  }

  private reportFailure() {
    if (this.failureReported) return;
    this.failureReported = true;
    this.report("No se pudo cambiar el modo de pantalla completa.");
  }

  showHint(touch: boolean) {
    if (this.hintSeen) return;
    this.hintSeen = true;
    try {
      if (this.storage.getItem(hintKey) === "1") return;
      this.storage.setItem(hintKey, "1");
    } catch {
      // The hint can still be shown once while the game runs in memory.
    }
    const text = touch
      ? "Para apreciar mejor el entorno, puedes jugar en horizontal"
      : "Para disfrutar mejor de nuestra historia, presiona F11";
    const option = touch
      ? " o activar la pantalla completa."
      : " o activa la pantalla completa.";
    element(this.hint, "p").textContent =
      text + (this.supported ? option : ".");
    this.hint.hidden = false;
    this.hintTimer = window.setTimeout(() => this.hideHint(), 8000);
  }

  hideHint() {
    window.clearTimeout(this.hintTimer);
    if (document.activeElement === this.hintButton)
      element<HTMLButtonElement>(this.shell, "#new-game").focus({
        preventScroll: true,
      });
    this.hint.hidden = true;
  }

  destroy() {
    this.events.abort();
    window.clearTimeout(this.hintTimer);
  }
}
