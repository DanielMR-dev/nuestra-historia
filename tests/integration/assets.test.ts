import sharp from "sharp";
import { productionStory } from "../../src/game/story.ts";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { outfits } from "../../src/game/catalog.ts";
import {
  characterPath,
  parsePortraits,
  parseSprite,
  portraitEntry,
} from "../../src/game/manifests.ts";
import { verifyAssets } from "../../scripts/validate-assets.ts";

async function manifest(filename: string) {
  const value: unknown = JSON.parse(await readFile(filename, "utf8"));
  return value;
}

describe("contratos de arte", () => {
  it("decodifica todos los recursos declarados y recorre los frames de producción", async () => {
    expect(await verifyAssets(process.cwd())).toEqual({
      sheets: 6,
      frames: 72,
      portraits: 30,
    });
  });

  it.each(outfits)(
    "resuelve el retrato apropiado de %s a su tamaño lógico",
    async (outfit) => {
      const location = characterPath("public", "paulina", outfit, true);
      const portraits = parsePortraits(
        await manifest(`${location}portraits.json`),
        "paulina",
        outfit,
      );
      expect(portraits.width).toBe(
        outfit === "sport" ? 1254 : outfit === "casual-green" ? 96 : 512,
      );
      expect(portraitEntry(portraits, "thoughtful")).toEqual({
        filename: "portrait-thoughtful.webp",
        width: 96,
        height: 96,
      });
      expect(portraitEntry(portraits, undefined).filename).toBe(
        "portrait-neutral.webp",
      );
    },
  );

  it("aplica valores predeterminados y rechaza grid, escala, rutas e índices incoherentes", async () => {
    const location = characterPath("public/", "paulina", "casual-green");
    const source = parseSprite(
      await manifest(`${location}sprite.json`),
      "paulina",
      "casual-green",
    );
    const defaults = {
      ...source,
      renderScale: undefined,
      logicalFrameWidth: undefined,
      logicalFrameHeight: undefined,
      origin: undefined,
    };
    expect(parseSprite(defaults, "paulina", "casual-green")).toMatchObject({
      renderScale: 1,
      logicalFrameWidth: 384,
      origin: { x: 0.5, y: 0.9375 },
    });
    for (const override of [
      { columns: 4 },
      { renderScale: 1 },
      { texture: "../../walk.webp" },
      { idleFrames: { ...source.idleFrames, up: 12 } },
      {
        animations: {
          ...source.animations,
          "walk-up": { frames: [-1], repeat: -1 },
        },
      },
    ])
      expect(() =>
        parseSprite({ ...source, ...override }, "paulina", "casual-green"),
      ).toThrow();
    expect(characterPath("/prototipo/", "paulina", "sport", true)).toBe(
      "/prototipo/assets/characters/paulina/portraits/sport/",
    );
    expect(() => characterPath("./", "..", "sport")).toThrow();
  });
});

it("decodifica el fondo de producción a sus dimensiones lógicas", async () => {
  const scene = productionStory.scenes.get("brazil-bedroom");
  if (!scene?.background) throw new Error("Falta el fondo de la habitación");
  const { path, width, height } = scene.background;
  expect(path).toBe(
    "assets/environments/chapter-01/brazil-bedroom/background.webp",
  );
  const decoder = sharp(`public/${path}`, { failOn: "warning" });
  expect(await decoder.metadata()).toMatchObject({
    format: "webp",
    width,
    height,
  });
  const { info } = await decoder.raw().toBuffer({ resolveWithObject: true });
  expect(info).toMatchObject({ width: 640, height: 384 });
});

it.each(["boxing-gym", "colombia-bedroom"])(
  "conserva el fondo provisional de %s sin pérdida en el build",
  async (id) => {
    const background = productionStory.scenes.get(id)?.background;
    if (!background) throw new Error(`Falta el fondo de ${id}`);
    const { path, width, height } = background;
    const image = sharp(`public/${path}`, { failOn: "warning" });
    expect(await image.metadata()).toMatchObject({
      format: "webp",
      width,
      height,
    });
    const source = sharp(
      `art-source/environments/chapter-01/${id}/background-master.png`,
    );
    expect(
      (await image.raw().toBuffer()).equals(await source.raw().toBuffer()),
    ).toBe(true);
  },
);

it("conserva el cristal provisional en WebP sin pérdida con alfa", async () => {
  const artwork = productionStory.fragments.get("connection")?.artwork;
  if (!artwork) throw new Error("Falta el cristal");
  const image = sharp(`public/${artwork.path}`);
  expect(await image.metadata()).toMatchObject({
    format: "webp",
    width: 48,
    height: 48,
    hasAlpha: true,
  });
  const source = sharp("art-source/items/fragments/connection-master.png");
  expect(
    (await image.raw().toBuffer()).equals(await source.raw().toBuffer()),
  ).toBe(true);
});
