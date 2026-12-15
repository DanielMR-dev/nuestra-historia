import type Phaser from "phaser";
import { walkKey } from "./assets.ts";
import type { WalkAssets } from "./assets.ts";
import type { Direction } from "./catalog.ts";
import { movement } from "./progress.ts";
import { footSize } from "./story.ts";
import type { Point } from "./story.ts";

export class Player {
  readonly hitbox: Phaser.GameObjects.Rectangle;
  readonly body: Phaser.Physics.Arcade.Body;
  readonly sprite: Phaser.GameObjects.Sprite;
  private moving = false;

  constructor(
    scene: Phaser.Scene,
    spawn: Point,
    public direction: Direction,
    private assets: WalkAssets,
    private speed = 90,
  ) {
    this.hitbox = scene.add
      .rectangle(
        spawn.x,
        spawn.y - footSize.height / 2,
        footSize.width,
        footSize.height,
      )
      .setVisible(false);
    scene.physics.add.existing(this.hitbox);
    this.body = this.hitbox.body as Phaser.Physics.Arcade.Body;
    this.body.setCollideWorldBounds(true).setAllowGravity(false);
    this.sprite = scene.add.sprite(spawn.x, spawn.y, assets.key);
    this.applyOutfit(assets);
  }

  get x() {
    return this.hitbox.x;
  }
  get y() {
    return this.hitbox.y + footSize.height / 2;
  }

  applyOutfit(assets: WalkAssets) {
    this.assets = assets;
    const { origin, renderScale, idleFrames } = assets.manifest;
    this.sprite.anims.stop();
    this.sprite
      .setTexture(assets.key, idleFrames[this.direction])
      .setScale(renderScale)
      .setOrigin(origin.x, origin.y);
    this.animate();
  }

  move(x: number, y: number) {
    const next = movement(x, y, this.direction, this.speed);
    this.body.setVelocity(next.x, next.y);
    this.direction = next.direction;
    this.moving = Boolean(x || y);
    this.animate();
  }

  sync() {
    this.sprite.setPosition(this.x, this.y).setDepth(this.y);
  }

  private animate() {
    if (this.moving)
      this.sprite.play(walkKey(this.assets.key, this.direction), true);
    else {
      if (this.sprite.anims.isPlaying) this.sprite.anims.stop();
      const frame = this.assets.manifest.idleFrames[this.direction];
      if (String(this.sprite.frame.name) !== String(frame))
        this.sprite.setFrame(frame);
    }
  }
}
