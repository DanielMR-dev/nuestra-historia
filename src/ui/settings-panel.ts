import type { Settings } from "../game/save.ts";
import { element } from "./interface.ts";

const ranges = {
  master: "#master",
  music: "#music",
  effects: "#effects",
  textSpeed: "#text-speed",
} as const;
type RangeKey = keyof typeof ranges;

export class SettingsPanel {
  readonly modal: HTMLDialogElement;
  private readonly status: HTMLElement;

  constructor(
    root: HTMLElement,
    settings: Settings,
    private readonly changed: (key: keyof Settings) => void,
    close: () => void,
  ) {
    this.modal = element(root, "#settings");
    this.status = element(root, "#settings-status");
    element<HTMLButtonElement>(root, "#close-settings").onclick = close;
    this.modal.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });
    for (const key of Object.keys(ranges) as RangeKey[]) {
      const input = element<HTMLInputElement>(root, ranges[key]);
      input.value = String(settings[key]);
      input.oninput = () => {
        settings[key] = input.valueAsNumber;
        this.changed(key);
      };
    }
    const reduced = element<HTMLInputElement>(root, "#reduced-motion");
    reduced.checked = settings.reducedMotion;
    reduced.onchange = () => {
      settings.reducedMotion = reduced.checked;
      this.changed("reducedMotion");
    };
    const ambient = element<HTMLInputElement>(root, "#ambient-effects");
    ambient.checked = settings.ambientEffects;
    ambient.onchange = () => {
      settings.ambientEffects = ambient.checked;
      this.changed("ambientEffects");
    };
    const touch = element<HTMLSelectElement>(root, "#touch-setting");
    touch.value = settings.touch;
    touch.onchange = () => {
      settings.touch =
        touch.value === "on" || touch.value === "off" ? touch.value : "auto";
      this.changed("touch");
    };
  }

  open() {
    this.status.textContent = "";
    this.modal.showModal();
  }

  report(error: boolean) {
    this.status.textContent = error
      ? "Los ajustes se aplicaron en esta sesión. No se pudieron guardar."
      : "";
  }
}
