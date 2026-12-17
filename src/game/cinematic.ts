import type { CinematicSequence, CinematicStep } from "./story.ts";

export async function runSequence(
  sequence: CinematicSequence,
  present: (
    step: CinematicStep,
    last: boolean,
  ) => Promise<"advance" | "skip" | "cancel">,
  signal: AbortSignal,
) {
  for (const [index, step] of sequence.steps.entries()) {
    if (signal.aborted) return;
    const result = await present(step, index === sequence.steps.length - 1);
    if (result === "cancel" || signal.aborted) return;
    if (result === "skip" && sequence.allowSkip) break;
  }
  return [...(sequence.actions ?? [])];
}
