// Editing a finished workout (Phase 4, P4-05, decision D24).
//
// Pure, like draft.ts: every function returns a new log and timestamps are
// passed in. Weights and reps (or a cardio set's time and stats) can change and sets or exercises can be
// removed; start and end times never change. While editing, a log may be
// invalid (an exercise with no sets left); logProblems says what to fix and
// cleanEditedLog drops the empty exercises and recomputes what's derived.

import { EXERCISE_NOTE_LIMIT } from "./draft";
import { workoutTotals } from "./totals";
import { isCardioSet, type CardioSet, type LoggedExercise, type LoggedSet, type StrengthSet, type WorkoutLog } from "./types";

/**
 * What an edit can change: weight and reps (or an assisted set's assist,
 * 1.1-D), or a cardio set's or hold's time and stats.
 */
export type LogSetPatch =
  | Partial<Pick<StrengthSet, "weight" | "reps" | "assistWeight">>
  | Partial<Omit<CardioSet, "done">>;

function assertExercise(log: WorkoutLog, index: number): LoggedExercise {
  const exercise = log.exercises[index];
  if (!exercise) throw new RangeError(`Exercise index out of range: ${index}`);
  return exercise;
}

function assertSet(exercise: LoggedExercise, index: number): void {
  if (!exercise.sets[index]) throw new RangeError(`Set index out of range: ${index}`);
}

const touched = (log: WorkoutLog, now: string, exercises: LoggedExercise[]): WorkoutLog => ({
  ...log,
  exercises,
  updatedAt: now,
});

/**
 * Changes a set's weight (in the set's own unit) or reps, or a cardio set's
 * time and stats. A stat set to undefined is removed.
 */
export function editLogSet(
  log: WorkoutLog,
  exerciseIndex: number,
  setIndex: number,
  patch: LogSetPatch,
  now: string
): WorkoutLog {
  const exercise = assertExercise(log, exerciseIndex);
  assertSet(exercise, setIndex);
  return touched(
    log,
    now,
    log.exercises.map((item, i) =>
      i !== exerciseIndex
        ? item
        : {
            ...item,
            sets: item.sets.map((set, j): LoggedSet => {
              if (j !== setIndex) return set;
              const next = { ...set, ...patch } as Record<string, unknown>;
              for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
              return next as LoggedSet;
            }),
          }
    )
  );
}

/** Sets an exercise's note (D27); "" removes it. */
export function editLogNote(
  log: WorkoutLog,
  exerciseIndex: number,
  note: string,
  now: string
): WorkoutLog {
  assertExercise(log, exerciseIndex);
  return touched(
    log,
    now,
    log.exercises.map((item, i) => {
      if (i !== exerciseIndex) return item;
      const next = { ...item };
      if (note === "") delete next.note;
      else next.note = note.slice(0, EXERCISE_NOTE_LIMIT);
      return next;
    })
  );
}

/** Removes a set. An exercise left with no sets stays until cleanEditedLog. */
export function removeLogSet(
  log: WorkoutLog,
  exerciseIndex: number,
  setIndex: number,
  now: string
): WorkoutLog {
  const exercise = assertExercise(log, exerciseIndex);
  assertSet(exercise, setIndex);
  return touched(
    log,
    now,
    log.exercises.map((item, i) =>
      i !== exerciseIndex ? item : { ...item, sets: item.sets.filter((_, j) => j !== setIndex) }
    )
  );
}

export function removeLogExercise(log: WorkoutLog, exerciseIndex: number, now: string): WorkoutLog {
  assertExercise(log, exerciseIndex);
  return touched(
    log,
    now,
    log.exercises.filter((_, i) => i !== exerciseIndex)
  );
}

/** What has to be fixed before the edit can be saved; empty when it's valid. */
export function logProblems(log: WorkoutLog): string[] {
  const problems: string[] = [];
  const sets = log.exercises.flatMap((exercise) => exercise.sets);
  if (sets.length === 0) {
    problems.push("Keep at least one set, or delete the workout instead.");
  }
  const strength = sets.filter((set): set is StrengthSet => !isCardioSet(set));
  const cardio = sets.filter(isCardioSet);
  if (strength.some((set) => !Number.isInteger(set.reps) || set.reps < 1)) {
    problems.push("Every set needs at least 1 rep.");
  }
  if (strength.some((set) => !Number.isFinite(set.weight) || set.weight < 0)) {
    problems.push("Weights can't be negative or empty.");
  }
  // Assisted sets (1.1-D) keep their help in assistWeight; 1.0 would reject
  // the whole log if it were negative.
  const assisted = strength.filter((set) => set.load === "assisted");
  if (assisted.some((set) => set.assistWeight === undefined || !Number.isFinite(set.assistWeight) || set.assistWeight < 0)) {
    problems.push("Every assisted set needs an assist weight.");
  }
  if (cardio.some((set) => !Number.isInteger(set.durationSec) || set.durationSec < 1)) {
    problems.push("Every timed set needs a time.");
  }
  return problems;
}

/**
 * The log as it will be saved: exercises with no sets are dropped, notes
 * are trimmed (an empty one is removed), and the exercise ids and totals
 * are recomputed. Totals keep the unit they were
 * saved in.
 */
export function cleanEditedLog(log: WorkoutLog): WorkoutLog {
  const exercises = log.exercises
    .filter((exercise) => exercise.sets.length > 0)
    .map((exercise) => {
      const next = { ...exercise };
      const note = exercise.note?.trim();
      if (note) next.note = note;
      else delete next.note;
      return next;
    });
  return {
    ...log,
    exercises,
    exerciseIds: [...new Set(exercises.map((exercise) => exercise.exerciseId))],
    totals: workoutTotals(exercises, log.totals.unit),
  };
}
