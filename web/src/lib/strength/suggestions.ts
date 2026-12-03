// What the logger suggests for each set (1.1-A): the numbers shown as
// placeholders, and what ✓ fills in on a set that isn't filled in yet.
//
// Pure, so it's tested without a browser. Before 1.1 a preset done for the
// first time had nothing to suggest, so ✓ stayed disabled and testers
// couldn't tick a set after typing only the weight. Now the routine's target
// reps fill in when nothing else does.

import { isDraftCardioSet, type DraftExercise } from "./draft";
import { isCardioSet, type LoggedSet } from "./types";
import { convertWeight, roundWeight } from "./units";

/** What tapping ✓ fills in on a set's empty fields. Either may be unknown. */
export type SetSuggestion = { weight?: number; reps?: number };

const TARGET_REPS = /^\s*(\d+)\s*(?:[–-]\s*\d+)?\s*$/;

/**
 * Reps to suggest from a routine target: "12" is 12, and a range like
 * "8–12" (or "8-12") is its low end, since hitting the bottom of the range
 * counts. Anything else ("30 s", "AMRAP") gives undefined.
 */
export function repsFromTarget(target: string | undefined): number | undefined {
  if (target === undefined) return undefined;
  const match = TARGET_REPS.exec(target);
  return match ? Number(match[1]) : undefined;
}

/**
 * What ✓ fills in for each set: the set above it in this workout if it has
 * both numbers, else last session's set in the same place (or its last set),
 * converted to this set's unit. When none of those give reps, the routine's
 * target reps do (1.1-A); the weight never comes from the target.
 * Undefined for cardio sets and when nothing is known.
 */
export function setSuggestions(
  exercise: DraftExercise,
  lastSets: readonly LoggedSet[] | undefined
): (SetSuggestion | undefined)[] {
  const previous = (lastSets ?? []).filter((set) => !isCardioSet(set));
  const targetReps = repsFromTarget(exercise.targetReps);
  return exercise.sets.map((set, index) => {
    if (isDraftCardioSet(set)) return undefined;
    const above = exercise.sets[index - 1];
    if (above && !isDraftCardioSet(above) && above.weight !== null && above.reps !== null) {
      return { weight: roundWeight(convertWeight(above.weight, above.unit, set.unit), set.unit), reps: above.reps };
    }
    const last = previous[index] ?? previous.at(-1);
    if (last && !isCardioSet(last)) {
      return { weight: roundWeight(convertWeight(last.weight, last.unit, set.unit), set.unit), reps: last.reps };
    }
    return targetReps === undefined ? undefined : { reps: targetReps };
  });
}
