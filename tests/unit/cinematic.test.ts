import { expect, it, vi } from "vitest";
import { runSequence } from "../../src/game/cinematic.ts";
import type { CinematicSequence } from "../../src/game/story.ts";

const sequence: CinematicSequence = {
  id: "test",
  steps: [
    { kind: "text", title: "Primero" },
    { kind: "text", title: "Después" },
  ],
  actions: [{ kind: "event", id: "finished" }],
};

it("commits only once after all required steps", async () => {
  const present = vi.fn(async () => "advance" as const);
  const result = await runSequence(
    sequence,
    present,
    new AbortController().signal,
  );
  expect(present.mock.calls).toHaveLength(2);
  expect(result).toEqual(sequence.actions);
});

it("keeps completion actions when skipping a skippable sequence", async () => {
  const present = vi.fn(async () => "skip" as const);
  expect(
    await runSequence(
      { ...sequence, allowSkip: true },
      present,
      new AbortController().signal,
    ),
  ).toEqual(sequence.actions);
  expect(present).toHaveBeenCalledTimes(1);
});

it("discards actions if cancelled during a pending step", async () => {
  const controller = new AbortController();
  expect(
    await runSequence(
      sequence,
      async () => {
        controller.abort();
        return "advance";
      },
      controller.signal,
    ),
  ).toBeUndefined();
});
