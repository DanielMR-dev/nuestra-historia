export type InputAction =
  "up" | "down" | "left" | "right" | "interact" | "advance" | "back" | "debug";

const keys: Readonly<Record<string, InputAction>> = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  KeyE: "interact",
  Enter: "advance",
  Space: "advance",
  Escape: "back",
  F2: "debug",
};

export class Input {
  private held = new Map<string, InputAction>();
  private pointers = new Map<number, HTMLButtonElement>();
  private events = new AbortController();
  private directional = new Set<InputAction>(["up", "down", "left", "right"]);

  constructor(
    root: HTMLElement,
    enabled: () => boolean,
    trigger: (action: InputAction) => void,
  ) {
    const { signal } = this.events;
    window.addEventListener(
      "keydown",
      (event) => {
        if (
          !enabled() ||
          !root.contains(event.target as Node) ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        )
          return;
        const action = keys[event.code];
        if (!action) return;
        if (
          (event.target as HTMLElement).closest("input, select, textarea") &&
          action !== "back"
        )
          return;
        if (
          (event.target as HTMLElement).closest("button") &&
          action === "advance"
        )
          return;
        if (action === "debug" && !import.meta.env.DEV) return;
        event.preventDefault();
        if (!event.repeat && !this.held.has(event.code)) {
          if (this.directional.has(action)) this.held.set(event.code, action);
          else trigger(action);
        }
      },
      { signal },
    );
    window.addEventListener("keyup", (event) => this.held.delete(event.code), {
      signal,
    });
    window.addEventListener("blur", () => this.clear(), { signal });
    document.addEventListener("visibilitychange", () => this.clear(), {
      signal,
    });
    root
      .querySelectorAll<HTMLButtonElement>("button[data-move]")
      .forEach((button) => {
        const action = button.dataset.move;
        if (
          action !== "up" &&
          action !== "down" &&
          action !== "left" &&
          action !== "right"
        )
          return;
        const key = (id: number) => `pointer:${id}`;
        button.addEventListener(
          "pointerdown",
          (event) => {
            if (event.button !== 0 || !enabled()) return;
            button.setPointerCapture(event.pointerId);
            this.pointers.set(event.pointerId, button);
            this.held.set(key(event.pointerId), action);
            event.preventDefault();
          },
          { signal },
        );
        for (const type of [
          "pointerup",
          "pointercancel",
          "lostpointercapture",
        ]) {
          button.addEventListener(
            type,
            (event) => {
              if (event instanceof PointerEvent) {
                this.pointers.delete(event.pointerId);
                this.held.delete(key(event.pointerId));
              }
            },
            { signal },
          );
        }
        // A keyboard or assistive-technology click gives a brief step.
        button.addEventListener(
          "click",
          (event) => {
            if (
              event.detail ||
              (event instanceof PointerEvent && event.pointerType)
            )
              return;
            if (!enabled()) return;
            this.held.set(action, action);
            window.setTimeout(() => this.held.delete(action), 130);
          },
          { signal },
        );
      });
  }

  axes() {
    let mask = 0;
    for (const action of this.held.values()) {
      if (action === "left") mask |= 1;
      if (action === "right") mask |= 2;
      if (action === "up") mask |= 4;
      if (action === "down") mask |= 8;
    }
    return {
      x: Number(Boolean(mask & 2)) - Number(Boolean(mask & 1)),
      y: Number(Boolean(mask & 8)) - Number(Boolean(mask & 4)),
    };
  }

  clear() {
    this.clearPointers();
    this.held.clear();
  }

  clearPointers() {
    for (const [id, button] of this.pointers) {
      this.held.delete(`pointer:${id}`);
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    }
    this.pointers.clear();
  }
  destroy() {
    this.events.abort();
    this.clear();
  }
}
