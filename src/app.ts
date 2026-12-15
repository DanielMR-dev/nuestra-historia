import Phaser from "phaser";
import { AssetManager } from "./game/assets.ts";
import type { WalkAssets } from "./game/assets.ts";
import type { Outfit } from "./game/catalog.ts";
import { Input } from "./game/input.ts";
import type { InputAction } from "./game/input.ts";
import {
  applyActions,
  atCheckpoint,
  initialProgress,
  meets,
  resolveCheckpoint,
} from "./game/progress.ts";
import type { Progress } from "./game/progress.ts";
import {
  loadSettings,
  LocalStorageAdapter,
  SaveService,
  saveKeys,
  storySaveKeys,
} from "./game/save.ts";
import type { SaveStatus, Settings, WriteResult } from "./game/save.ts";
import { productionStory, story as prototypeStory } from "./game/story.ts";
import type { Action, Interaction } from "./game/story.ts";
import {
  BootScene,
  MainMenuScene,
  PreloadScene,
  WorldScene,
} from "./game/world.ts";
import { PrototypeAudio } from "./ui/audio.ts";
import { DialogueView } from "./ui/dialogue.ts";
import { element, mount } from "./ui/interface.ts";
import { DebugPanel } from "./ui/debug-panel.ts";
import { SettingsPanel } from "./ui/settings-panel.ts";

const writeMessages: Record<WriteResult, string> = {
  saved: "Recuerdo guardado.",
  "saved-cleanup-failed":
    "Nueva partida guardada. El respaldo anterior sigue en este navegador.",
  failed: "No se pudo guardar. Tu progreso sigue disponible en esta sesión.",
  invalid:
    "El checkpoint no es válido. Se conservó el progreso de esta sesión.",
  conflict:
    "Otra pestaña modificó el guardado. Puedes seguir en esta sesión o volver al menú para cargar el progreso del navegador.",
  protected:
    "El guardado del navegador está protegido. El progreso de esta sesión se conserva en memoria.",
};

const modes = {
  story: { ...storySaveKeys, catalog: productionStory },
  prototype: { ...saveKeys, catalog: prototypeStory },
};
type Mode = keyof typeof modes;

export class GameApp {
  private readonly storage = new LocalStorageAdapter();
  private readonly saves: Record<Mode, SaveService>;
  private mode: Mode = "story";
  private readonly audio = new PrototypeAudio();
  private readonly touchMedia = matchMedia("(pointer: coarse)");
  private settings = loadSettings(
    this.storage,
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  private readonly game: Phaser.Game;
  private readonly assets: AssetManager;
  private readonly world = new WorldScene();
  private readonly input: Input;
  private readonly dialogue: DialogueView;
  private readonly menu: HTMLElement;
  private readonly play: HTMLElement;
  private readonly viewport: HTMLElement;
  private readonly loading: HTMLElement;
  private readonly pause: HTMLDialogElement;
  private readonly settingsPanel: SettingsPanel;
  private readonly confirm: HTMLDialogElement;
  private readonly debug?: DebugPanel;
  private readonly notice: HTMLElement;
  private readonly continueButton: HTMLButtonElement;
  private progress = initialProgress(productionStory);
  private walk?: WalkAssets;
  private outfit: Outfit = this.progress.player.outfitId;
  private status: SaveStatus = { kind: "unavailable" };
  private saveStatus = "Sin sesión";
  private running = false;
  private busy = false;
  private booted = false;
  private outfitBusy = false;
  private failStorage = false;
  private noticeTimer?: number;
  private targetLabel = "";
  private settingsFromPause = false;

  constructor(private readonly root: HTMLElement) {
    mount(root);
    this.menu = this.get("#menu");
    this.play = this.get("#play");
    this.loading = this.get("#loading");
    this.viewport = this.get(".viewport");
    this.pause = this.get("#pause");
    this.settingsPanel = new SettingsPanel(
      root,
      this.settings,
      (key) => this.changeSetting(key),
      () => this.closeSettings(),
    );
    this.confirm = this.get("#confirm");
    this.notice = this.get("#notice");
    this.continueButton = this.get("#continue");
    const storage = {
      getItem: (key: string) => this.storage.getItem(key),
      setItem: (key: string, value: string) => {
        if (this.failStorage && key !== saveKeys.settings)
          throw new DOMException("Fallo simulado", "QuotaExceededError");
        this.storage.setItem(key, value);
      },
      removeItem: (key: string) => this.storage.removeItem(key),
    };
    this.saves = {
      story: new SaveService(storage, undefined, modes.story),
      prototype: new SaveService(storage, undefined, modes.prototype),
    };
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      width: 480,
      height: 270,
      parent: "canvas",
      backgroundColor: "#dde4cd",
      pixelArt: true,
      roundPixels: true,
      banner: false,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      physics: { default: "arcade", arcade: { gravity: { x: 0, y: 0 } } },
      scene: [
        new BootScene(() => {
          this.booted = true;
          this.refreshMenu();
        }),
        new MainMenuScene(),
        new PreloadScene(),
        this.world,
      ],
    });
    this.assets = new AssetManager(this.game, import.meta.env.BASE_URL);
    this.input = new Input(
      root,
      () => this.running,
      (action) => this.onInput(action),
    );
    this.dialogue = new DialogueView(
      root,
      this.assets,
      () => this.settings,
      () => this.outfit,
      () => this.catalog,
      (progress, actions) => {
        this.input.clear();
        this.focusWorld();
        void this.apply(progress, actions);
      },
      () => this.notify("No se pudo mostrar el retrato."),
    );
    this.listenControls();
    if (import.meta.env.DEV) {
      this.debug = new DebugPanel(root, this.assets, {
        outfit: () => this.outfit,
        progress: () => this.progress,
        status: () => this.saveStatus,
        changeOutfit: (outfit) => this.changeOutfit(outfit),
        visibility: (open) => this.world.debugVisibility(open),
        dialogue: () => {
          if (this.mode === "prototype" && this.canMove() && !this.outfitBusy)
            this.openDialogue({
              kind: "dialogue",
              id: "guide-first",
              repeatId: "guide-again",
            });
        },
        cinematic: () => {
          if (
            this.canMove() &&
            !this.outfitBusy &&
            this.progress.sceneId === "prototype-annex"
          ) {
            this.openDialogue({ kind: "cinematic", id: "test-annex-arrival" });
          } else this.notify("La cinemática de prueba está en el anexo.");
        },
        checkpoint: () => {
          if (this.canMove())
            void this.apply(this.progress, [
              { kind: "checkpoint", id: this.progress.checkpointId },
            ]);
        },
        failure: (active) => {
          this.failStorage = active;
        },
        reset: () => this.requestNew(),
        notify: (message) => this.notify(message),
      });
    }
    this.refreshMenu();
  }

  private get save() {
    return this.saves[this.mode];
  }

  private get catalog() {
    return modes[this.mode].catalog;
  }

  private get<T extends HTMLElement>(selector: string): T {
    return element<T>(this.root, selector);
  }

  private click(selector: string, callback: () => void) {
    this.get<HTMLButtonElement>(selector).onclick = callback;
  }

  private listenControls() {
    this.click("#new-game", () => this.requestNew());
    this.click("#open-prototype", () => this.changeMode("prototype"));
    this.click("#close-prototype", () => this.changeMode("story"));
    this.click("#continue", () => {
      if (this.status.kind === "valid" || this.status.kind === "recovered")
        void this.start(this.status.save.progress, false);
    });
    this.click("#menu-settings", () => this.openSettings(false));
    this.click("#pause-settings", () => this.openSettings(true));
    this.click("#open-pause", () => this.openPause());
    this.click("#resume", () => this.closePause());
    this.click("#back-menu", () => {
      void this.returnToMenu();
    });
    this.click("#interact", () => {
      this.onInput("interact");
    });
    this.click("#cancel-new", () => this.confirm.close());
    this.click("#confirm-new", () => {
      this.confirm.close();
      void this.start(initialProgress(this.catalog), true);
    });
    this.pause.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.closePause();
    });
    this.touchMedia.addEventListener("change", () => this.updateTouch());
    window.addEventListener("storage", (event) => {
      const { primary, backup } = modes[this.mode];
      if (event.key !== null && event.key !== primary && event.key !== backup)
        return;
      if (!this.running && !this.busy && !this.confirm.open) this.refreshMenu();
      else if (this.save.externalChange()) this.reportSave("conflict");
    });
    document.addEventListener("visibilitychange", () =>
      this.playSceneMusic(this.canMove()),
    );
    window.addEventListener("resize", () => {
      if (!this.play.hidden) this.game.scale.refresh();
    });
  }

  private changeMode(mode: Mode) {
    if (this.busy || this.running || this.confirm.open) return;
    this.mode = mode;
    this.refreshMenu();
    this.get("#new-game").focus();
  }

  private refreshMenu() {
    const prototype = this.mode === "prototype";
    this.get("#menu-mode").hidden = !prototype;
    this.get("#open-prototype").hidden = prototype;
    this.get("#close-prototype").hidden = !prototype;
    this.get("#new-game").textContent = prototype
      ? "Nueva partida de prueba"
      : "Nueva partida";
    this.status = this.save.inspect();
    const status = this.status;
    this.get<HTMLButtonElement>("#new-game").disabled =
      !this.booted || this.busy;
    this.continueButton.disabled =
      !this.booted ||
      this.busy ||
      (status.kind !== "valid" && status.kind !== "recovered");
    const note = this.get("#save-note");
    if (status.kind === "valid" || status.kind === "recovered") {
      const chapter = this.catalog.chapters.get(status.save.progress.chapterId);
      note.textContent =
        status.kind === "recovered"
          ? "Puedes continuar desde la copia de respaldo."
          : (chapter?.title ?? "");
      if (status.protected)
        note.textContent +=
          " Hay datos de una versión futura. La sesión se jugará en memoria.";
    } else {
      note.textContent = {
        empty: "",
        corrupt:
          "El guardado está dañado. Puedes iniciar una partida nueva con confirmación.",
        future:
          "El guardado requiere otra versión del juego. Puedes jugar en memoria.",
        unavailable:
          "El almacenamiento no está disponible. El progreso puede perderse al cerrar la página.",
      }[status.kind];
    }
  }

  private requestNew() {
    if (!this.booted || this.busy || this.outfitBusy) return;
    if (
      this.running ||
      ["valid", "recovered", "corrupt"].includes(this.status.kind)
    ) {
      this.input.clear();
      const isProtected = "protected" in this.status && this.status.protected;
      this.get("#confirm-text").textContent = isProtected
        ? "¿Quieres comenzar desde el principio en memoria? El guardado del navegador se conservará."
        : this.mode === "prototype"
          ? "¿Quieres reiniciar el prototipo? Se reemplazará únicamente la partida de prueba."
          : "¿Quieres comenzar nuestra historia desde el principio? Se reemplazará únicamente la partida narrativa.";
      this.confirm.showModal();
    } else void this.start(initialProgress(this.catalog), true);
  }

  private async start(progress: Progress, replace: boolean) {
    if (!this.booted || this.busy || this.outfitBusy) return;
    this.busy = true;
    this.input.clear();
    this.audio.unlock(this.settings);
    this.pause.close();
    this.play.hidden = false;
    this.menu.hidden = true;
    this.setLoading(true);
    this.game.scale.refresh();
    try {
      await this.loadWorld(progress);
      this.running = true;
      if (replace) await this.persist(progress, true);
      else if (this.status.kind === "recovered")
        this.notify("Partida recuperada desde la copia de respaldo.");
      this.updateTouch();
      this.refreshHud();
      this.playSceneMusic(true);
    } catch {
      this.notify("No se pudo cargar el escenario. Vuelve a intentarlo.");
      if (!this.running) {
        this.play.hidden = true;
        this.menu.hidden = false;
      }
    } finally {
      this.busy = false;
      this.setLoading(false);
      if (this.running) this.focusWorld();
      else this.refreshMenu();
    }
  }

  private setLoading(active: boolean) {
    this.loading.hidden = !active;
    this.get<HTMLButtonElement>("#open-pause").disabled = active;
    this.get<HTMLButtonElement>("#interact").disabled = active;
    if (import.meta.env.DEV)
      this.get<HTMLButtonElement>("#open-debug").disabled = active;
  }

  private async loadWorld(progress: Progress) {
    const checkpoint = resolveCheckpoint(
      progress,
      progress.checkpointId,
      this.catalog,
    );
    const scene = checkpoint && this.catalog.scenes.get(checkpoint.sceneId);
    if (!checkpoint || !scene || progress.sceneId !== scene.id)
      throw new Error("Escenario desconocido");
    const previousScene = this.running
      ? this.catalog.scenes.get(this.progress.sceneId)
      : undefined;
    const walk = await new Promise<WalkAssets>((complete, fail) => {
      this.game.scene.start("preload", {
        load: async () => {
          const [assets] = await Promise.all([
            this.assets.walk(progress.player.outfitId),
            this.assets.loadScenery(scene),
          ]);
          return assets;
        },
        complete,
        fail,
      });
    })
      .catch(async (error: unknown) => {
        await Promise.all([
          this.assets.retainWalks(...(this.walk ? [this.walk] : [])),
          this.assets.retainScenery(previousScene),
        ]);
        throw error;
      })
      .finally(() => this.game.scene.stop("preload"));
    const width = scene.background ? scene.width : 480;
    const height = scene.background ? scene.height : 270;
    this.viewport.style.setProperty("--scene-aspect", `${width} / ${height}`);
    this.viewport.style.setProperty(
      "--scene-background",
      scene.environment?.backgroundColor ?? "#dce2c9",
    );
    this.game.scale.setGameSize(width, height);
    this.progress = progress;
    this.walk = walk;
    this.outfit = progress.player.outfitId;
    this.game.scene.stop("main-menu");
    this.game.scene.stop("world");
    await new Promise<void>((resolve) => {
      this.game.scene.start("world", {
        scene,
        checkpoint,
        progress: () => this.progress,
        walk,
        input: this.input,
        canMove: () => this.canMove(),
        describe: (entry?: Interaction) => this.describe(entry),
        trigger: (entry: Interaction) => this.interaction(entry),
        debug: () => this.debug?.open ?? false,
        inspect: (player, fps) => this.debug?.update(player, fps),
        fadeIn: !this.settings.reducedMotion,
        ready: () => resolve(),
      } satisfies import("./game/world.ts").WorldOptions);
    });
    await Promise.all([
      this.assets.retainWalks(walk),
      this.assets.retainScenery(scene),
    ]);
    this.game.scale.refresh();
    this.debug?.refresh();
  }

  private async returnToMenu() {
    if (this.busy || this.outfitBusy) return;
    this.running = false;
    this.input.clear();
    this.dialogue.cancel();
    this.pause.close();
    this.settingsPanel.modal.close();
    this.audio.playing(false);
    this.game.scene.stop("world");
    this.game.scene.start("main-menu");
    this.walk = undefined;
    this.debug?.toggle(false);
    this.play.hidden = true;
    this.menu.hidden = false;
    // Scene shutdown and asset removal are ordered on the scene manager queue.
    this.busy = true;
    await new Promise<void>((resolve) =>
      this.game.events.once(Phaser.Core.Events.POST_STEP, resolve),
    );
    await Promise.all([this.assets.retainWalks(), this.assets.retainScenery()]);
    this.busy = false;
    this.refreshMenu();
    this.get("#new-game").focus();
  }

  private canMove() {
    return (
      this.running &&
      !this.busy &&
      !this.pause.open &&
      !this.settingsPanel.modal.open &&
      !this.confirm.open &&
      !this.dialogue.modal.open
    );
  }

  private focusWorld() {
    this.viewport.focus({ preventScroll: true });
  }

  private onInput(action: InputAction) {
    if (action === "debug") {
      if (this.canMove()) this.debug?.toggle();
      return;
    }
    if (action === "back") {
      if (this.settingsPanel.modal.open) this.closeSettings();
      else if (this.confirm.open) this.confirm.close();
      else if (this.pause.open) this.closePause();
      else if (this.dialogue.modal.open) this.dialogue.dismissNotification();
      else if (this.canMove()) this.openPause();
      return;
    }
    if (this.dialogue.modal.open) {
      if (action === "advance" || action === "interact")
        this.dialogue.advance();
      return;
    }
    if (action === "interact" && this.canMove() && !this.outfitBusy) {
      const entry = this.world.target();
      if (entry) this.interaction(entry);
      else this.notify("Acércate a un objeto o personaje para interactuar.");
      this.focusWorldIfClear();
    }
  }

  private focusWorldIfClear() {
    if (this.canMove()) this.focusWorld();
  }

  private interaction(entry: Interaction) {
    if (!this.canMove() || this.outfitBusy) return;
    this.input.clear();
    const action = entry.action;
    if (action.kind === "dialogue" || action.kind === "cinematic") {
      this.openDialogue(action);
    } else void this.apply(this.progress, [action]);
  }

  private openDialogue(action: Action) {
    const cinematic =
      action.kind === "cinematic"
        ? this.catalog.cinematics.get(action.id)
        : undefined;
    const id = cinematic?.dialogueId ?? action.id;
    const first = this.catalog.dialogues.get(id);
    const next =
      first && meets(this.progress, first.conditions) ? id : action.repeatId;
    if (next && this.dialogue.start(next, this.progress, cinematic?.actions)) {
      this.input.clear();
      if (first?.id === next && first.presentation === "notification")
        this.audio.cue();
    }
  }

  private async apply(progress: Progress, actions: Action[]) {
    if (this.busy || this.outfitBusy) return;
    const result = applyActions(progress, actions, this.catalog);
    const id = result.checkpointId;
    if (!id) {
      this.progress = result.progress;
      if (actions.some((action) => action.kind === "item"))
        this.notify("Objeto de prueba recogido.");
      this.refreshHud();
      return;
    }
    const checkpoint = resolveCheckpoint(result.progress, id, this.catalog);
    if (!checkpoint) {
      this.notify("Este punto de guardado todavía no está disponible.");
      return;
    }
    this.busy = true;
    this.input.clear();
    try {
      const entered = result.transition
        ? applyActions(
            result.progress,
            checkpoint.entryActions ?? [],
            this.catalog,
          ).progress
        : result.progress;
      const next = atCheckpoint(entered, checkpoint, this.outfit, this.catalog);
      if (result.transition || checkpoint.sceneId !== this.progress.sceneId) {
        this.setLoading(true);
        await this.loadWorld(next);
        this.playSceneMusic(true);
      } else {
        if (next.player.outfitId !== this.outfit) {
          const walk = await this.assets.walk(next.player.outfitId);
          this.world.player?.applyOutfit(walk);
          this.walk = walk;
          this.outfit = next.player.outfitId;
          await this.assets.retainWalks(walk);
        }
        this.progress = next;
      }
      this.refreshHud();
      if (result.fragmentId) this.audio.cue();
      const fragment =
        this.mode === "story" && result.fragmentId
          ? this.catalog.fragments.get(result.fragmentId)
          : undefined;
      await this.persist(next, false, fragment?.name);
    } catch {
      this.notify(
        "No se pudo completar el cambio de escenario. Inténtalo de nuevo.",
      );
    } finally {
      this.setLoading(false);
      this.busy = false;
      this.focusWorldIfClear();
    }
  }

  private async persist(
    progress: Progress,
    replace = false,
    fragment?: string,
  ) {
    this.reportSave(
      await this.save.writeExclusive(progress, replace),
      fragment,
    );
  }

  private reportSave(result: WriteResult, fragment?: string) {
    this.saveStatus = writeMessages[result];
    const message = fragment
      ? `Fragmento obtenido · ${fragment}. ${this.saveStatus}`
      : this.saveStatus;
    this.notify(message, result !== "saved");
  }

  private describe(entry?: Interaction) {
    const label = entry
      ? `Interactuar · ${entry.label} (E)`
      : "Explora el escenario";
    if (this.targetLabel !== label) {
      this.targetLabel = label;
      this.get("#interaction-prompt").textContent = label;
    }
  }

  private refreshHud() {
    this.world.refresh();
    const chapter = this.get("#chapter");
    chapter.hidden = this.mode === "prototype";
    chapter.textContent =
      this.catalog.chapters.get(this.progress.chapterId)?.title ?? "";
    this.get("#area").textContent =
      this.catalog.scenes.get(this.progress.sceneId)?.title ?? "";
    this.get("#fragments").textContent =
      `Fragmentos: ${this.progress.collectedFragments.length}`;
    this.debug?.updateState();
  }

  private notify(message: string, persistent = false) {
    window.clearTimeout(this.noticeTimer);
    this.notice.hidden = false;
    this.notice.textContent = message;
    if (!persistent)
      this.noticeTimer = window.setTimeout(() => {
        this.notice.hidden = true;
      }, 3200);
  }

  private playSceneMusic(active: boolean) {
    const scene = this.catalog.scenes.get(this.progress.sceneId);
    this.audio.playing(
      active && !document.hidden && scene?.environment?.music !== "off",
    );
  }

  private openPause() {
    if (!this.canMove() || this.outfitBusy) return;
    this.input.clear();
    this.pause.showModal();
    this.audio.playing(false);
  }

  private closePause() {
    this.pause.close();
    this.input.clear();
    this.playSceneMusic(this.running);
    this.focusWorldIfClear();
  }

  private openSettings(fromPause: boolean) {
    this.settingsFromPause = fromPause;
    this.pause.close();
    this.input.clear();
    this.settingsPanel.open();
  }

  private changeSetting(key: keyof Settings) {
    if (key === "touch") this.updateTouch();
    if (key === "master" || key === "music" || key === "effects") {
      this.audio.unlock(this.settings);
      if (key === "master" || key === "effects") this.audio.cue();
      if (key === "music") {
        if (this.settingsFromPause)
          this.playSceneMusic(this.settings.music > 0);
        else this.audio.playing(!document.hidden && this.settings.music > 0);
      }
    }
    try {
      this.storage.setItem(saveKeys.settings, JSON.stringify(this.settings));
      this.settingsPanel.report(false);
    } catch {
      this.settingsPanel.report(true);
    }
  }

  private closeSettings() {
    this.settingsPanel.modal.close();
    this.audio.playing(false);
    if (this.settingsFromPause) this.openPause();
    else this.get("#menu-settings").focus();
  }

  private updateTouch() {
    this.get("#touch").hidden =
      this.settings.touch === "off" ||
      (this.settings.touch === "auto" && !this.touchMedia.matches);
  }

  private async changeOutfit(outfit: Outfit) {
    if (!this.canMove() || this.outfitBusy || outfit === this.outfit) return;
    this.outfitBusy = true;
    try {
      const walk = await this.assets.walk(outfit);
      this.world.player?.applyOutfit(walk);
      this.outfit = outfit;
      this.walk = walk;
      await this.assets.retainWalks(walk);
    } catch {
      this.notify(
        "No se pudo cargar el vestuario. Puedes volver a seleccionarlo.",
      );
    } finally {
      this.outfitBusy = false;
    }
  }
}
