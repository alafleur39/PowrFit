// The workout clock (1.1-B). Testers felt timed before they'd done anything,
// because the clock ran from the moment a routine was tapped. It now starts on
// the Start timer tap or the first ticked set, whichever comes first. Pure, so
// the logger header, Home and the in-progress strip all agree.

import type { WorkoutDraft } from "@/lib/strength";
import { formatElapsed } from "@/lib/workout/format";

/**
 * When the clock started, or null while it hasn't. A draft saved before 1.1
 * has no clockStartedAt; it started at startedAt, so an in-progress workout
 * keeps its running time across the update.
 */
export function clockStart(draft: WorkoutDraft): string | null {
  if (typeof draft.clockStartedAt === "string") return draft.clockStartedAt;
  if (draft.clockStartedAt === null) return null;
  return draft.startedAt;
}

/** Starts the clock at `now`. Already running: returns the same draft. No pause, by design. */
export function startClock(draft: WorkoutDraft, now: string): WorkoutDraft {
  if (clockStart(draft) !== null) return draft;
  return { ...draft, clockStartedAt: now, updatedAt: now };
}

/** Starts the clock once any set is done. Unticking later never resets it. */
export function autoStartClock(draft: WorkoutDraft, now: string): WorkoutDraft {
  const anyDone = draft.exercises.some((exercise) => exercise.sets.some((set) => set.done));
  return anyDone ? startClock(draft, now) : draft;
}

/** "Not started" until the clock runs, then "12:34". */
export function clockLabel(draft: WorkoutDraft, nowMs: number): string {
  const start = clockStart(draft);
  return start === null ? "Not started" : formatElapsed(start, nowMs);
}
