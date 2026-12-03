// What the logger suggests for each set (1.1-A): the numbers shown as
// placeholders, and what ✓ fills in on a set that isn't filled in yet.
//
// Pure, so it's tested without a browser. Before 1.1 a preset done for the
// first time had nothing to suggest, so ✓ stayed disabled and testers
// couldn't tick a set after typing only the weight. Now the routine's target
// reps fill in when nothing else does.

import { isDraftCardioSet, type DraftExercise, type DraftStrengthSet } from "./draft";
import { isCardioSet, type LoggedSet, type StrengthSet } from "./types";
import { convertWeight, roundWeight } from "./units";

/**
 * What tapping ✓ fills in on a set's empty fields. Either may be unknown.
 * `weight` is the value of the set's weight field: added weight for
 * bodyweight sets, the assist for assisted ones (1.1-D).
 */
export type SetSuggestion = { weight?: number; reps?: number };

/** The number in a set's weight field (1.1-D): the assist, or an added weight (empty is 0). */
function fieldValue(set: Pick<DraftStrengthSet, "weight" | "load" | "assistWeight">): number | null {
  if (set.load === "assisted") return set.assistWeight ?? null;
  if (set.load === "bodyweight") return set.weight ?? 0;
  return set.weight;
}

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
 * converted to this set's unit. Only sets with the same load are used, and
 * an assisted set's suggestion is its assist (1.1-D). When none of those
 * give reps, the routine's target reps do (1.1-A); the weight never comes
 * from the target, and a time target ("30 s") gives nothing.
 * Undefined for cardio sets and when nothing is known.
 */
export function setSuggestions(
  exercise: DraftExercise,
  lastSets: readonly LoggedSet[] | undefined
): (SetSuggestion | undefined)[] {
  const targetReps = repsFromTarget(exercise.targetReps);
  return exercise.sets.map((set, index) => {
    if (isDraftCardioSet(set)) return undefined;
    const convert = (value: number, unit: DraftStrengthSet["unit"]) =>
      roundWeight(convertWeight(value, unit, set.unit), set.unit);
    const above = exercise.sets[index - 1];
    if (above && !isDraftCardioSet(above) && above.load === set.load && above.reps !== null) {
      const value = fieldValue(above);
      if (value !== null) return { weight: convert(value, above.unit), reps: above.reps };
    }
    const previous = (lastSets ?? []).filter(
      (item): item is StrengthSet => !isCardioSet(item) && item.load === set.load
    );
    const last = previous[index] ?? previous.at(-1);
    const value = last ? fieldValue(last) : null;
    if (last && value !== null) return { weight: convert(value, last.unit), reps: last.reps };
    return targetReps === undefined ? undefined : { reps: targetReps };
  });
}
