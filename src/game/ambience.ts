import type Phaser from "phaser";
import type { AmbientLight } from "./story.ts";

export class SceneAmbience {
  private readonly lights: Phaser.GameObjects.Graphics[] = [];
  private readonly tweens: Phaser.Tweens.Tween[] = [];

  constructor(scene: Phaser.Scene, entries: AmbientLight[], motion: boolean) {
    for (const entry of entries) {
      const graphics = scene.add.graphics().setDepth(1);
      const color = Number.parseInt(entry.color.slice(1), 16);
      if (entry.kind === "star") {
        graphics
          .fillStyle(color, entry.alpha)
          .fillRect(entry.x, entry.y, entry.width, entry.height);
      } else {
        for (let inset = 0; inset < 3; inset++) {
          const step = inset * 3;
          graphics
            .fillStyle(color, entry.alpha / 3)
            .fillRect(
              entry.x + step,
              entry.y + step,
              entry.width - step * 2,
              entry.height - step * 2,
            );
        }
      }
      this.lights.push(graphics);
      if (motion) {
        this.tweens.push(
          scene.tweens.add({
            targets: graphics,
            alpha: { from: 1, to: entry.kind === "star" ? 0.18 : 0.55 },
            duration: entry.period,
            ease: "Sine.inOut",
            yoyo: true,
            repeat: -1,
          }),
        );
      }
    }
  }

  destroy() {
    for (const tween of this.tweens) tween.remove();
    for (const light of this.lights) light.destroy();
  }
}
