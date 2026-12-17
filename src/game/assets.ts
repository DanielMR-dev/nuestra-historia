import Phaser from "phaser";
import type { SceneDefinition, SceneImage } from "./story.ts";
import { directions } from "./catalog.ts";
import type { Direction, Expression, Outfit } from "./catalog.ts";
import {
  characterPath,
  parsePortraits,
  parseSprite,
  portraitEntry,
} from "./manifests.ts";
import type { PortraitManifest, SpriteManifest } from "./manifests.ts";

export interface WalkAssets {
  key: string;
  manifest: SpriteManifest;
}
export interface Portrait {
  image: HTMLImageElement;
  width: number;
  height: number;
}
export const sceneImageKey = (asset: SceneImage) => `environment:${asset.path}`;

export const walkKey = (key: string, direction: Direction) =>
  `${key}:walk-${direction}`;

async function json(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`No se pudo cargar ${url}`);
  const data: unknown = await response.json();
  return data;
}

async function image(url: string, width: number, height: number) {
  const element = new Image();
  element.src = url;
  await element.decode();
  if (element.naturalWidth !== width || element.naturalHeight !== height)
    throw new Error(`Dimensiones incorrectas: ${url}`);
  return element;
}

export class AssetManager {
  private scenery = new Map<string, Promise<void>>();
  private walks = new Map<string, Promise<WalkAssets>>();
  private portraits = new Map<string, Promise<PortraitManifest>>();
  private images = new Map<string, Promise<Portrait>>();

  constructor(
    private readonly game: Phaser.Game,
    private readonly base: string,
  ) {}

  walk(outfit: Outfit): Promise<WalkAssets> {
    const key = `paulina:${outfit}`;
    const existing = this.walks.get(key);
    if (existing) return existing;
    const pending = this.loadWalk(outfit, key).catch((error: unknown) => {
      this.walks.delete(key);
      this.remove(key);
      throw error;
    });
    this.walks.set(key, pending);
    return pending;
  }

  private async loadWalk(outfit: Outfit, key: string) {
    const path = characterPath(this.base, "paulina", outfit);
    const manifest = parseSprite(
      await json(`${path}sprite.json`),
      "paulina",
      outfit,
    );
    const texture = await image(
      path + manifest.texture,
      manifest.sheetWidth,
      manifest.sheetHeight,
    );
    const added = this.game.textures.addSpriteSheet(key, texture, {
      frameWidth: manifest.frameWidth,
      frameHeight: manifest.frameHeight,
      margin: 0,
      spacing: 0,
      endFrame: manifest.totalFrames - 1,
    });
    if (!added) throw new Error(`No se pudo registrar ${key}`);
    for (const direction of directions) {
      const { frames, repeat } = manifest.animations[`walk-${direction}`];
      this.game.anims.create({
        key: walkKey(key, direction),
        frames: frames.map((frame) => ({ key, frame })),
        repeat,
        frameRate: manifest.frameRate,
      });
    }
    return { key, manifest };
  }

  private remove(key: string) {
    for (const direction of directions)
      this.game.anims.remove(walkKey(key, direction));
    if (this.game.textures.exists(key)) this.game.textures.remove(key);
  }

  async retainWalks(...keep: WalkAssets[]) {
    const keys = new Set(keep.map((entry) => entry.key));
    for (const [key, pending] of this.walks) {
      if (keys.has(key)) continue;
      await pending.catch(() => undefined);
      // A failed request may already have been retried.
      if (this.walks.get(key) !== pending) continue;
      this.walks.delete(key);
      this.remove(key);
    }
  }

  picture(asset: SceneImage) {
    return image(this.base + asset.path, asset.width, asset.height);
  }

  async loadScenery(scene: SceneDefinition) {
    const layers = scene.layers ?? [];
    const images = scene.background ? [scene.background, ...layers] : layers;
    await Promise.all(images.map((asset) => this.sceneImage(asset)));
  }

  private sceneImage(asset: SceneImage) {
    const key = sceneImageKey(asset);
    const existing = this.scenery.get(key);
    if (existing) return existing;
    const pending = image(this.base + asset.path, asset.width, asset.height)
      .then((element) => {
        const texture = this.game.textures.addImage(key, element);
        if (!texture) throw new Error(`No se pudo registrar ${key}`);
        texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      })
      .catch((error: unknown) => {
        this.scenery.delete(key);
        throw error;
      });
    this.scenery.set(key, pending);
    return pending;
  }

  async retainScenery(...scenes: (SceneDefinition | undefined)[]) {
    const keys = new Set(
      scenes.flatMap((scene) => {
        if (!scene) return [];
        return [scene.background, ...(scene.layers ?? [])].flatMap((image) =>
          image ? [sceneImageKey(image)] : [],
        );
      }),
    );
    for (const [key, pending] of this.scenery) {
      if (keys.has(key)) continue;
      await pending.catch(() => undefined);
      if (this.scenery.get(key) !== pending) continue;
      this.scenery.delete(key);
      this.game.textures.remove(key);
    }
  }

  async portrait(
    outfit: Outfit,
    expression?: Expression,
    characterId = "paulina",
  ): Promise<Portrait> {
    const path = characterPath(this.base, characterId, outfit, true);
    let pending = this.portraits.get(path);
    if (!pending) {
      pending = json(`${path}portraits.json`)
        .then((data) => parsePortraits(data, characterId, outfit))
        .catch((error: unknown) => {
          this.portraits.delete(path);
          throw error;
        });
      this.portraits.set(path, pending);
    }
    const manifest = await pending;
    const { filename, width, height } = portraitEntry(manifest, expression);
    const url = path + filename;
    const existing = this.images.get(url);
    if (existing) return existing;
    // The view holds its own reference while displayed. Keep only requests in flight here.
    const loading = image(url, manifest.width, manifest.height).then(
      (element) => ({ image: element, width, height }),
    );
    this.images.set(url, loading);
    try {
      return await loading;
    } finally {
      this.images.delete(url);
    }
  }
}
