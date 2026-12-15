import { readFile, readdir } from "node:fs/promises";
import { join, basename } from "node:path";
import sharp from "sharp";
import { directions, outfits } from "../src/game/catalog.ts";
import {
  characterPath,
  parsePortraits,
  parseSprite,
} from "../src/game/manifests.ts";

async function files(path: string) {
  return readdir(path, { recursive: true });
}

export async function verifyAssets(root: string) {
  const paths = [join(root, "public"), join(root, "art-source")];
  for (const path of paths) {
    if (
      (await files(path)).some((file) =>
        /(?:\.|:)zone\.identifier$/i.test(basename(file)),
      )
    ) {
      throw new Error(`Se encontró Zone.Identifier en ${path}`);
    }
  }
  const publicRoot = join(root, "public");
  const readJson = async (file: string): Promise<unknown> =>
    JSON.parse(await readFile(file, "utf8"));
  const declared = new Set<string>();
  let frames = 0;
  let portraits = 0;
  async function alpha(path: string, width: number, height: number) {
    const bytes = await readFile(path);
    const decoder = sharp(bytes, { failOn: "warning" });
    const metadata = await decoder.metadata();
    const lossless =
      bytes.toString("ascii", 12, 16) === "VP8L" ||
      (bytes.toString("ascii", 12, 16) === "VP8X" &&
        bytes.toString("ascii", 30, 34) === "VP8L");
    if (
      metadata.format !== "webp" ||
      !lossless ||
      !metadata.hasAlpha ||
      metadata.width !== width ||
      metadata.height !== height ||
      (metadata.pages ?? 1) !== 1
    )
      throw new Error(`WebP inválido: ${path}`);
    const pixels = await decoder.extractChannel("alpha").raw().toBuffer();
    if (
      pixels.length !== width * height ||
      !pixels.includes(0) ||
      !pixels.some((value) => value > 0)
    ) {
      throw new Error(`Alfa inválido: ${path}`);
    }
    declared.add(path);
    return pixels;
  }

  for (const outfit of outfits) {
    const directory = characterPath(publicRoot, "paulina", outfit);
    const sprite = parseSprite(
      await readJson(join(directory, "sprite.json")),
      "paulina",
      outfit,
    );
    const pixels = await alpha(
      join(directory, sprite.texture),
      sprite.sheetWidth,
      sprite.sheetHeight,
    );
    if (
      sprite.columns !== 3 ||
      sprite.rows !== directions.length ||
      sprite.frameRate !== 8
    )
      throw new Error(`Cuadrícula de Paulina inválida: ${outfit}`);
    directions.forEach((direction, row) => {
      const start = row * sprite.columns;
      const sequence = sprite.animations[`walk-${direction}`];
      if (
        sequence.frames.join(",") !==
          [start, start + 1, start + 2, start + 1].join(",") ||
        sequence.repeat !== -1 ||
        sprite.idleFrames[direction] !== start + 1
      )
        throw new Error(`Secuencia inválida: ${outfit}/${direction}`);
      for (let column = 0; column < sprite.columns; column++) {
        let visible = false;
        for (let line = 0; line < sprite.frameHeight && !visible; line++) {
          const offset =
            (row * sprite.frameHeight + line) * sprite.sheetWidth +
            column * sprite.frameWidth;
          visible = pixels
            .subarray(offset, offset + sprite.frameWidth)
            .some((value) => value > 0);
        }
        if (!visible)
          throw new Error(`Celda vacía: ${outfit}/${direction}/${column}`);
        frames++;
      }
    });
    const portraitDirectory = characterPath(
      publicRoot,
      "paulina",
      outfit,
      true,
    );
    const manifest = parsePortraits(
      await readJson(join(portraitDirectory, "portraits.json")),
      "paulina",
      outfit,
    );
    for (const filename of Object.values(manifest.expressions)) {
      await alpha(
        join(portraitDirectory, filename),
        manifest.width,
        manifest.height,
      );
      portraits++;
    }
  }
  const production = join(publicRoot, "assets", "characters", "paulina");
  for (const path of await files(production)) {
    if (path.endsWith(".webp") && !declared.has(join(production, path)))
      throw new Error(`Recurso sin manifiesto: ${path}`);
  }
  return { sheets: outfits.length, frames, portraits };
}

if (import.meta.main) {
  try {
    const { sheets, frames, portraits } = await verifyAssets(process.cwd());
    process.stdout.write(
      `${sheets} hojas, ${frames} celdas visibles y ${portraits} retratos WebP verificados.\n`,
    );
  } catch (error) {
    process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  }
}
