import type { AssetManager } from "../game/assets.ts";
import { expressions, member, outfits } from "../game/catalog.ts";
import type { Outfit } from "../game/catalog.ts";
import type { Player } from "../game/player.ts";
import type { Progress } from "../game/progress.ts";
import { element, expressionLabels, showPortrait } from "./interface.ts";

interface DebugControls {
  outfit: () => Outfit;
  progress: () => Progress;
  status: () => string;
  changeOutfit: (outfit: Outfit) => Promise<void>;
  visibility: (open: boolean) => void;
  dialogue: () => void;
  cinematic: () => void;
  checkpoint: () => void;
  failure: (active: boolean) => void;
  reset: () => void;
  notify: (text: string) => void;
}

export class DebugPanel {
  private readonly view: HTMLElement;
  private readonly button: HTMLButtonElement;
  private readonly outfit: HTMLSelectElement;
  private readonly expression: HTMLSelectElement;
  private readonly portrait: HTMLElement;
  private readonly report: HTMLElement;
  private readonly viewportReport: HTMLElement;
  private readonly state: HTMLElement;
  private token = 0;

  constructor(
    root: HTMLElement,
    private readonly assets: AssetManager,
    private readonly controls: DebugControls,
  ) {
    this.view = element(root, "#debug");
    this.button = element(root, "#open-debug");
    this.outfit = element(root, "#outfit");
    this.expression = element(root, "#expression");
    this.portrait = element(root, "#debug-portrait");
    this.report = element(root, "#inspect");
    this.viewportReport = element(root, "#viewport-inspect");
    this.state = element(root, "#state");
    this.button.onclick = () => this.toggle();
    this.outfit.onchange = () => {
      if (!member(outfits, this.outfit.value)) return;
      this.outfit.disabled = true;
      void controls.changeOutfit(this.outfit.value).finally(() => {
        this.outfit.disabled = false;
        this.refresh();
      });
    };
    this.expression.onchange = () => {
      void this.showPortrait();
    };
    element<HTMLButtonElement>(root, "#test-dialogue").onclick =
      controls.dialogue;
    element<HTMLButtonElement>(root, "#test-cinematic").onclick =
      controls.cinematic;
    element<HTMLButtonElement>(root, "#test-checkpoint").onclick =
      controls.checkpoint;
    element<HTMLButtonElement>(root, "#test-reset").onclick = controls.reset;
    const failure = element<HTMLInputElement>(root, "#test-storage");
    failure.onchange = () => controls.failure(failure.checked);
  }

  get open() {
    return !this.view.hidden;
  }

  toggle(open = !this.open) {
    this.view.hidden = !open;
    this.button.setAttribute("aria-expanded", String(open));
    if (open) this.refresh();
    else {
      this.token++;
      this.portrait.replaceChildren();
    }
    this.controls.visibility(open);
  }

  refresh() {
    if (!this.open) return;
    this.outfit.value = this.controls.outfit();
    this.updateState();
    void this.showPortrait();
  }

  updateState() {
    if (this.open)
      this.state.textContent = JSON.stringify(
        this.controls.progress(),
        null,
        2,
      );
  }

  updateViewport(report: string) {
    this.viewportReport.textContent = report;
  }

  update(player: Player, fps: number) {
    const progress = this.controls.progress();
    const animation = player.sprite.anims.isPlaying
      ? player.sprite.anims.currentAnim?.key
      : "Reposo";
    this.report.textContent = [
      `FPS ${Math.round(fps)} · x ${player.x.toFixed(1)} · y ${player.y.toFixed(1)}`,
      `Dirección ${player.direction} · Frame ${player.sprite.frame.name} · ${animation}`,
      `Vestuario ${this.controls.outfit()} · Checkpoint ${progress.checkpointId}`,
      `${progress.chapterId} / ${progress.sceneId} · ${this.controls.status()}`,
      `Fragmentos: ${progress.collectedFragments.join(", ") || "—"}`,
    ].join("\n");
  }

  private async showPortrait() {
    const token = ++this.token;
    const expression = this.expression.value;
    if (!member(expressions, expression)) return;
    this.portrait.replaceChildren();
    try {
      const asset = await this.assets.portrait(
        this.controls.outfit(),
        expression,
      );
      if (token === this.token && this.open)
        showPortrait(
          this.portrait,
          asset,
          `Paulina · ${expressionLabels[expression]}`,
        );
    } catch {
      if (token === this.token)
        this.controls.notify("No se pudo cargar el retrato de prueba.");
    }
  }
}
