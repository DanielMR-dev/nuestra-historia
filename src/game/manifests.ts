import { directions, expressions, member, record, validId } from "./catalog.ts";
import type { Direction, Expression } from "./catalog.ts";

interface Identity {
  characterId: string;
  outfitId: string;
  version: string;
}
export interface SpriteManifest extends Identity {
  texture: string;
  frameWidth: number;
  frameHeight: number;
  sheetWidth: number;
  sheetHeight: number;
  columns: number;
  rows: number;
  totalFrames: number;
  frameRate: number;
  animations: Record<`walk-${Direction}`, { frames: number[]; repeat: number }>;
  idleFrames: Record<Direction, number>;
  logicalFrameWidth: number;
  logicalFrameHeight: number;
  renderScale: number;
  origin: { x: number; y: number };
}
export interface PortraitManifest extends Identity {
  width: number;
  height: number;
  logicalWidth: number;
  logicalHeight: number;
  defaultExpression: Expression;
  expressions: Record<Expression, string>;
}

function invalid(field: string): never {
  throw new Error(`Manifiesto inválido: ${field}`);
}
function integer(value: unknown, field: string) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0)
    invalid(field);
  return value;
}
function positive(value: unknown, field: string) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
    invalid(field);
  return value;
}
function webp(value: unknown) {
  if (
    typeof value !== "string" ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*\.webp$/.test(value)
  )
    invalid("WebP");
  return value;
}
function identity(
  value: Record<string, unknown>,
  characterId: string,
  outfitId: string,
): Identity {
  if (
    !validId(characterId) ||
    !validId(outfitId) ||
    value.characterId !== characterId ||
    value.outfitId !== outfitId ||
    typeof value.version !== "string" ||
    !/^\d+\.\d+\.\d+$/.test(value.version)
  )
    invalid("identidad");
  return { characterId, outfitId, version: value.version };
}
function fraction(value: unknown) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1
  )
    invalid("origin");
  return value;
}
function exactKeys<T extends string, V>(
  keys: readonly T[],
  entry: (key: T) => V,
): Record<T, V> {
  return Object.fromEntries(keys.map((key) => [key, entry(key)])) as Record<
    T,
    V
  >;
}

export function parseSprite(
  value: unknown,
  characterId: string,
  outfitId: string,
): SpriteManifest {
  if (!record(value)) invalid("sprite");
  const ids = identity(value, characterId, outfitId);
  const frameWidth = integer(value.frameWidth, "frameWidth");
  const frameHeight = integer(value.frameHeight, "frameHeight");
  const sheetWidth = integer(value.sheetWidth, "sheetWidth");
  const sheetHeight = integer(value.sheetHeight, "sheetHeight");
  const columns = integer(value.columns, "columns");
  const rows = integer(value.rows, "rows");
  const totalFrames = integer(value.totalFrames, "totalFrames");
  if (
    sheetWidth !== frameWidth * columns ||
    sheetHeight !== frameHeight * rows ||
    totalFrames !== columns * rows
  )
    invalid("cuadrícula");
  const logicalFrameWidth = integer(
    value.logicalFrameWidth === undefined
      ? frameWidth
      : value.logicalFrameWidth,
    "logicalFrameWidth",
  );
  const logicalFrameHeight = integer(
    value.logicalFrameHeight === undefined
      ? frameHeight
      : value.logicalFrameHeight,
    "logicalFrameHeight",
  );
  const renderScale = positive(
    value.renderScale === undefined
      ? logicalFrameWidth / frameWidth
      : value.renderScale,
    "renderScale",
  );
  if (
    Math.abs(frameWidth * renderScale - logicalFrameWidth) > 1e-6 ||
    Math.abs(frameHeight * renderScale - logicalFrameHeight) > 1e-6
  )
    invalid("escala uniforme");
  const { animations: rawAnimations, idleFrames: rawIdle } = value;
  if (
    !record(rawAnimations) ||
    !record(rawIdle) ||
    Object.keys(rawAnimations).length !== directions.length ||
    Object.keys(rawIdle).length !== directions.length
  )
    invalid("direcciones");
  const frame = (value: unknown) => {
    if (
      typeof value !== "number" ||
      !Number.isInteger(value) ||
      value < 0 ||
      value >= totalFrames
    )
      invalid("índice de frame");
    return value;
  };
  const walkKeys = directions.map((direction) => `walk-${direction}` as const);
  const animations = exactKeys(walkKeys, (key) => {
    const animation = rawAnimations[key];
    if (
      !record(animation) ||
      !Array.isArray(animation.frames) ||
      !animation.frames.length ||
      typeof animation.repeat !== "number" ||
      !Number.isInteger(animation.repeat) ||
      animation.repeat < -1
    )
      invalid(key);
    return { frames: animation.frames.map(frame), repeat: animation.repeat };
  });
  const idleFrames = exactKeys(directions, (direction) =>
    frame(rawIdle[direction]),
  );
  const origin =
    value.origin === undefined ? { x: 0.5, y: 0.9375 } : value.origin;
  if (!record(origin)) invalid("origin");
  return {
    ...ids,
    texture: webp(value.texture),
    frameWidth,
    frameHeight,
    sheetWidth,
    sheetHeight,
    columns,
    rows,
    totalFrames,
    frameRate: positive(value.frameRate, "frameRate"),
    animations,
    idleFrames,
    logicalFrameWidth,
    logicalFrameHeight,
    renderScale,
    origin: { x: fraction(origin.x), y: fraction(origin.y) },
  };
}

export function parsePortraits(
  value: unknown,
  characterId: string,
  outfitId: string,
): PortraitManifest {
  if (!record(value)) invalid("retratos");
  const ids = identity(value, characterId, outfitId);
  const width = integer(value.width, "width");
  const height = integer(value.height, "height");
  const { expressions: rawExpressions, defaultExpression } = value;
  if (
    !record(rawExpressions) ||
    Object.keys(rawExpressions).length !== expressions.length ||
    !member(expressions, defaultExpression)
  )
    invalid("expresiones");
  const files = exactKeys(expressions, (expression) =>
    webp(rawExpressions[expression]),
  );
  if (new Set(Object.values(files)).size !== expressions.length)
    invalid("retratos repetidos");
  return {
    ...ids,
    width,
    height,
    logicalWidth: integer(
      value.logicalWidth === undefined ? width : value.logicalWidth,
      "logicalWidth",
    ),
    logicalHeight: integer(
      value.logicalHeight === undefined ? height : value.logicalHeight,
      "logicalHeight",
    ),
    defaultExpression,
    expressions: files,
  };
}

export function characterPath(
  base: string,
  characterId: string,
  outfitId: string,
  portraits = false,
) {
  if (!validId(characterId) || !validId(outfitId)) invalid("ruta");
  return `${base.endsWith("/") ? base : `${base}/`}assets/characters/${characterId}/${portraits ? "portraits/" : ""}${outfitId}/`;
}

export function portraitEntry(
  manifest: PortraitManifest,
  expression: Expression | undefined,
) {
  return {
    filename: manifest.expressions[expression ?? manifest.defaultExpression],
    width: manifest.logicalWidth,
    height: manifest.logicalHeight,
  };
}
