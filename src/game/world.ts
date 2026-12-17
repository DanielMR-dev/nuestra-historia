import Phaser from "phaser";
import { SceneAmbience } from "./ambience.ts";
import { sceneImageKey } from "./assets.ts";
import type { WalkAssets } from "./assets.ts";
import type { Input } from "./input.ts";
import { Player } from "./player.ts";
import { available, nearestInteraction } from "./progress.ts";
import type { Progress } from "./progress.ts";
import type { Checkpoint, Interaction, SceneDefinition } from "./story.ts";

export type WorldOptions = {
  scene: SceneDefinition;
  checkpoint: Checkpoint;
  progress: () => Progress;
  walk: WalkAssets;
  input: Input;
  canMove: () => boolean;
  describe: (entry?: Interaction) => void;
  trigger: (entry: Interaction) => void;
  debug: () => boolean;
  inspect: (player: Player, fps: number) => void;
  ready: (player: Player) => void;
  zoom?: number;
  fadeIn?: boolean;
  ambience: () => { enabled: boolean; motion: boolean };
};

export class WorldScene extends Phaser.Scene {
  player?: Player;
  private options?: WorldOptions;
  private ambience?: SceneAmbience;
  private phoneMark?: Phaser.GameObjects.Graphics;
  private phonePulse?: Phaser.Tweens.Tween;
  private markers = new Map<
    string,
    {
      icon?: Phaser.GameObjects.Rectangle;
      label: Phaser.GameObjects.Text;
    }
  >();
  private outline?: Phaser.GameObjects.Graphics;
  private currentTrigger?: string;
  private reportAt = 0;

  constructor() {
    super("world");
  }

  create(options: WorldOptions) {
    this.options = options;
    this.currentTrigger = undefined;
    this.reportAt = 0;
    const { scene, checkpoint, walk } = options;
    if (scene.background) {
      this.add
        .image(0, 0, sceneImageKey(scene.background))
        .setOrigin(0)
        .setDepth(-1);
    } else this.drawPrototypeGround(scene);
    for (const layer of scene.layers ?? []) {
      this.add
        .image(layer.x, layer.y, sceneImageKey(layer))
        .setOrigin(0)
        .setDepth(layer.depth);
    }
    this.physics.world.setBounds(0, 0, scene.width, scene.height);
    this.player = new Player(
      this,
      checkpoint.spawn,
      options.progress().player.direction,
      walk,
    );
    for (const solid of scene.solids) {
      const npc = solid.style === "npc";
      const shape = this.add
        .rectangle(
          solid.x,
          solid.y,
          solid.width,
          solid.height,
          npc ? 0xbe8c91 : 0x7f9477,
        )
        .setOrigin(0)
        .setDepth(solid.y + solid.height);
      if (scene.background) shape.setVisible(false);
      else shape.setStrokeStyle(1, npc ? 0x704e52 : 0x566f58);
      this.physics.add.existing(shape, true);
      this.physics.add.collider(this.player.hitbox, shape);
    }
    if (!scene.background)
      for (const entry of scene.interactions) this.addMarker(entry);
    this.outline = this.add.graphics().setDepth(scene.height + 2);
    this.refresh();
    this.refreshAmbience();
    const camera = this.cameras.main;
    camera
      .setBounds(0, 0, scene.width, scene.height)
      .setBackgroundColor(scene.environment?.backgroundColor ?? "#dde4cd")
      .setZoom(options.zoom ?? 1);
    camera.centerOn(this.player.x, this.player.y);
    camera.startFollow(this.player.hitbox, true, 1, 1);
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.syncPlayer, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.syncPlayer, this);
      this.phoneIndicator(false);
      this.ambience?.destroy();
      this.ambience = undefined;
      this.options = undefined;
      this.player = undefined;
      this.outline = undefined;
      this.markers.clear();
    });
    const player = this.player;
    if (options.fadeIn) {
      camera.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () =>
        options.ready(player),
      );
      const color = scene.environment?.backgroundColor
        ? camera.backgroundColor
        : { red: 61, green: 50, blue: 43 };
      camera.fadeIn(180, color.red, color.green, color.blue);
    } else options.ready(player);
  }

  phoneIndicator(active: boolean) {
    this.phonePulse?.remove();
    this.phonePulse = undefined;
    this.phoneMark?.destroy();
    this.phoneMark = undefined;
    const point = this.options?.scene.phone;
    if (!active || !point) return;
    const { x, y } = point;
    this.phoneMark = this.add
      .graphics()
      .setDepth((this.options?.scene.height ?? 0) + 1)
      .fillStyle(0x49314d, 0.95)
      .fillRect(x - 8, y - 8, 17, 14)
      .fillStyle(0xf8bbcc)
      .fillRect(x - 5, y - 5, 11, 8)
      .lineStyle(1, 0x9a526e)
      .beginPath()
      .moveTo(x - 5, y - 5)
      .lineTo(x, y - 1)
      .lineTo(x + 5, y - 5)
      .strokePath();
    const settings = this.options?.ambience();
    if (settings?.enabled && settings.motion)
      this.phonePulse = this.tweens.add({
        targets: this.phoneMark,
        alpha: 0.55,
        duration: 800,
        yoyo: true,
        repeat: -1,
      });
  }

  refreshAmbience() {
    this.ambience?.destroy();
    this.ambience = undefined;
    const settings = this.options?.ambience();
    const lights = this.options?.scene.environment?.lights;
    if (settings?.enabled && lights?.length)
      this.ambience = new SceneAmbience(this, lights, settings.motion);
  }

  private drawPrototypeGround(scene: SceneDefinition) {
    const annex = scene.id === "prototype-annex";
    const ground = this.add.graphics();
    ground
      .fillStyle(annex ? 0xe7d9cb : 0xdde4cd)
      .fillRect(0, 0, scene.width, scene.height);
    for (let y = 24; y < scene.height; y += 16) {
      for (let x = 8; x < scene.width; x += 16) {
        if ((x + y) % 48 === 0)
          ground.fillStyle(annex ? 0xd6c3b5 : 0xc6d3ae).fillRect(x, y, 2, 2);
      }
    }
    ground
      .fillStyle(annex ? 0xeedfd0 : 0xeee3cb)
      .fillRect(24, 118, scene.width - 48, 29);
  }

  private syncPlayer(time: number) {
    const player = this.player;
    const options = this.options;
    if (!player || !options) return;
    player.sync();
    if (!options.debug() || time < this.reportAt) return;
    const { x, y, width, height } = player.body;
    this.outline
      ?.clear()
      .lineStyle(1, 0xb04765)
      .strokeRect(x, y, width, height);
    this.outline?.lineStyle(1, 0x707bad);
    for (const solid of options.scene.solids)
      this.outline?.strokeRect(solid.x, solid.y, solid.width, solid.height);
    this.outline?.lineStyle(1, 0x8d5260);
    for (const entry of options.scene.interactions)
      this.outline?.strokeCircle(entry.x, entry.y, entry.radius);
    options.inspect(player, this.game.loop.actualFps);
    this.reportAt = time + 75;
  }

  private addMarker(entry: Interaction) {
    if (entry.kind === "trigger") return;
    const colors = {
      npc: 0x915b64,
      item: 0xa27645,
      fragment: 0xb26679,
      door: 0x5a7360,
      checkpoint: 0x6a815d,
      memory: 0xb26679,
    };
    const color = colors[entry.kind];
    const icon =
      entry.kind === "npc"
        ? undefined
        : this.add
            .rectangle(entry.x, entry.y, 12, 12, color)
            .setAngle(entry.kind === "fragment" ? 45 : 0)
            .setDepth(entry.y - 1);
    const label = this.add
      .text(entry.x, entry.y - 11, entry.label, {
        fontFamily: "monospace",
        fontSize: "9px",
        color: "#40342e",
        backgroundColor: "#f8efe2",
        padding: { x: 2, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setDepth((this.options?.scene.height ?? 0) + 1);
    this.markers.set(entry.id, { icon, label });
  }

  refresh() {
    const options = this.options;
    if (!options) return;
    for (const entry of options.scene.interactions) {
      const marker = this.markers.get(entry.id);
      if (!marker) continue;
      const usable = available(entry, options.progress());
      const visible = usable || entry.kind === "door";
      const alpha = usable ? 1 : 0.45;
      marker.icon?.setVisible(visible).setAlpha(alpha);
      marker.label.setVisible(visible).setAlpha(alpha);
    }
  }

  debugVisibility(visible: boolean) {
    this.outline?.setVisible(visible);
  }

  target(triggers = false) {
    const options = this.options;
    const player = this.player;
    if (!options?.canMove() || !player) return;
    return nearestInteraction(
      options.scene.interactions,
      options.progress(),
      player,
      player.direction,
      triggers,
    );
  }

  update() {
    const options = this.options;
    const player = this.player;
    if (!player || !options) return;
    const axes = options.canMove() ? options.input.axes() : { x: 0, y: 0 };
    player.move(axes.x, axes.y);
    options.describe(this.target());
    const trigger = this.target(true);
    if (options.canMove() && this.currentTrigger !== trigger?.id) {
      this.currentTrigger = trigger?.id;
      if (trigger) options.trigger(trigger);
    }
  }
}

export class BootScene extends Phaser.Scene {
  constructor(private readonly ready: () => void) {
    super("boot");
  }
  create() {
    this.scene.start("main-menu");
    this.ready();
  }
}

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super("main-menu");
  }
}

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("preload");
  }
  create({
    load,
    complete,
    fail,
  }: {
    load: () => Promise<WalkAssets>;
    complete: (assets: WalkAssets) => void;
    fail: (error: unknown) => void;
  }) {
    void load().then(complete, fail);
  }
}
