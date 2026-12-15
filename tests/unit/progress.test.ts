import { describe, expect, it } from "vitest";
import {
  applyActions,
  atCheckpoint,
  initialProgress,
  meets,
  movement,
  nearestInteraction,
  resolveCheckpoint,
} from "../../src/game/progress.ts";
import { safeSpawn, story } from "../../src/game/story.ts";

describe("reglas del prototipo", () => {
  it("normaliza diagonales y mantiene una dirección compatible", () => {
    const diagonal = movement(1, -1, "right", 90);
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(90);
    expect(diagonal.direction).toBe("right");
    expect(movement(1, -1, "down", 90).direction).toBe("up");
    expect(movement(0, 0, "left", 90)).toEqual({
      x: 0,
      y: 0,
      direction: "left",
    });
  });

  it("resuelve interacción por distancia, disponibilidad y orientación", () => {
    const progress = initialProgress();
    const scene = story.scenes.get(progress.sceneId);
    if (!scene) throw new Error("Falta el patio");
    const entries = scene.interactions;
    expect(
      nearestInteraction(entries, progress, { x: 159, y: 132 }, "right")?.id,
    ).toBe("guide");
    expect(
      nearestInteraction(entries, progress, { x: 590, y: 132 }, "right"),
    ).toBeUndefined();
    const guide = entries[0];
    if (!guide) throw new Error("Falta la guía");
    expect(
      nearestInteraction(
        [{ ...guide, facing: true }],
        progress,
        { x: 143, y: 132 },
        "left",
      ),
    ).toBeUndefined();
    const tied = [
      { ...guide, id: "b" },
      { ...guide, id: "a" },
    ];
    expect(nearestInteraction(tied, progress, guide, "left")?.id).toBe("a");
  });

  it("completa los acontecimientos del fragmento una sola vez y restaura en un lugar seguro", () => {
    const progress = initialProgress();
    expect(resolveCheckpoint(progress, "prototype-annex")).toBeUndefined();
    const first = applyActions(progress, [
      { kind: "fragment", id: "test-fragment" },
      { kind: "event", id: "guide-met" },
    ]);
    expect(first.checkpointId).toBe("prototype-fragment");
    expect(progress.collectedFragments).toEqual([]);
    expect(first.progress.completedObjectives).toEqual([
      "collect-test-fragment",
    ]);
    expect(first.progress.completedEvents).toEqual([
      "fragment-found",
      "guide-met",
    ]);
    expect(
      meets(first.progress, [{ kind: "event", id: "guide-met", absent: true }]),
    ).toBe(false);
    const second = applyActions(first.progress, [
      { kind: "fragment", id: "test-fragment" },
      { kind: "event", id: "guide-met" },
    ]);
    expect(second).toEqual({ progress: first.progress });
    const checkpoint = resolveCheckpoint(second.progress, "prototype-annex");
    if (!checkpoint) throw new Error("No se desbloqueó el anexo");
    const state = atCheckpoint(second.progress, checkpoint, "garden");
    expect(state.player).toMatchObject({
      outfitId: "garden",
      direction: "right",
    });
    expect(state.sceneId).toBe("prototype-annex");
    const scene = story.scenes.get("prototype-world");
    if (!scene) throw new Error("Falta el patio");
    expect(safeSpawn(scene, { x: 251, y: 52 })).toBe(false);
    expect(safeSpawn(scene, { x: 74, y: 132 })).toBe(true);
  });
});
