export const directions = ["down", "left", "right", "up"] as const;
export type Direction = (typeof directions)[number];
export const outfits = [
  "casual-green",
  "sport",
  "casual-brown",
  "home-denim",
  "travel",
  "garden",
] as const;
export type Outfit = (typeof outfits)[number];
export const expressions = [
  "neutral",
  "happy",
  "curious",
  "thoughtful",
  "surprised",
] as const;
export type Expression = (typeof expressions)[number];
export const emotionalFragments = {
  connection: "Conexión",
  encounter: "Encuentro",
  closeness: "Cercanía",
  vulnerability: "Vulnerabilidad",
  trust: "Confianza",
  memories: "Recuerdos",
  hope: "Esperanza",
} as const;

export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function member<T extends string>(
  values: readonly T[],
  value: unknown,
): value is T {
  return (
    typeof value === "string" && values.some((candidate) => candidate === value)
  );
}

export function validId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
