// Built-in preset routines (P1-10): a push / pull / legs split, plus (1.1-C)
// a bodyweight day and warm-up / cool-down stretch routines.
//
// Presets are read-only and ship with the app, so they work offline. To
// change one, the user saves a copy to their own routines and edits that.
// Only exercise names and set/rep targets come from common programming;
// no third-party artwork or layout is reused.

import type { Routine } from "./types";

/** Fixed so presets compare equal across builds. */
const PRESET_DATE = "2026-10-16T00:00:00.000Z";

export const PRESET_ROUTINES: readonly Routine[] = [
  {
    id: "preset-push-day",
    name: "Push day",
    notes: "Chest, shoulders and triceps.",
    exercises: [
      { exerciseId: "barbell-bench-press", targetSets: 4, targetReps: "6–8" },
      { exerciseId: "incline-dumbbell-press", targetSets: 3, targetReps: "8–12" },
      { exerciseId: "seated-dumbbell-shoulder-press", targetSets: 3, targetReps: "8–12" },
      { exerciseId: "cable-fly", targetSets: 3, targetReps: "12–15" },
      { exerciseId: "lateral-raise", targetSets: 3, targetReps: "12–15" },
      { exerciseId: "triceps-pushdown", targetSets: 3, targetReps: "10–12" },
      { exerciseId: "overhead-cable-triceps-extension", targetSets: 3, targetReps: "12" },
    ],
    createdAt: PRESET_DATE,
    updatedAt: PRESET_DATE,
  },
  {
    id: "preset-pull-day",
    name: "Pull day",
    notes: "Back, rear delts and biceps.",
    exercises: [
      { exerciseId: "barbell-row", targetSets: 4, targetReps: "6" },
      { exerciseId: "lat-pulldown", targetSets: 4, targetReps: "10" },
      { exerciseId: "one-arm-dumbbell-row", targetSets: 3, targetReps: "12" },
      { exerciseId: "reverse-fly-machine", targetSets: 3, targetReps: "12" },
      { exerciseId: "machine-preacher-curl", targetSets: 4, targetReps: "12" },
      { exerciseId: "hammer-curl", targetSets: 3, targetReps: "15" },
    ],
    createdAt: PRESET_DATE,
    updatedAt: PRESET_DATE,
  },
  {
    id: "preset-leg-day",
    name: "Leg day",
    notes: "Quads, hamstrings, glutes and calves.",
    exercises: [
      { exerciseId: "barbell-back-squat", targetSets: 3, targetReps: "10" },
      { exerciseId: "romanian-deadlift", targetSets: 3, targetReps: "8–12" },
      { exerciseId: "bulgarian-split-squat", targetSets: 3, targetReps: "10–15" },
      { exerciseId: "lying-leg-curl", targetSets: 3, targetReps: "10" },
      { exerciseId: "leg-extension", targetSets: 3, targetReps: "10" },
      { exerciseId: "dumbbell-calf-raise", targetSets: 3, targetReps: "10–15" },
    ],
    createdAt: PRESET_DATE,
    updatedAt: PRESET_DATE,
  },
  // 1.1-C: a no-equipment day, and stretch routines to bookend any workout.
  // Time-tracked targets are written "30 s" (1.1 shared contract).
  {
    id: "preset-bodyweight-day",
    name: "Bodyweight day",
    notes: "Calisthenics: no equipment needed.",
    exercises: [
      { exerciseId: "push-up", targetSets: 3, targetReps: "8–12" },
      { exerciseId: "pull-up", targetSets: 3, targetReps: "5–8" },
      { exerciseId: "dip", targetSets: 3, targetReps: "8–12" },
      { exerciseId: "pike-push-up", targetSets: 3, targetReps: "8" },
      { exerciseId: "bodyweight-lunge", targetSets: 3, targetReps: "10" },
      { exerciseId: "hollow-body-hold", targetSets: 3, targetReps: "30 s" },
      { exerciseId: "side-plank", targetSets: 2, targetReps: "30 s" },
    ],
    createdAt: PRESET_DATE,
    updatedAt: PRESET_DATE,
  },
  {
    id: "preset-warm-up",
    name: "Warm-up",
    notes: "Five minutes of moving stretches before you lift.",
    exercises: [
      { exerciseId: "arm-circles", targetSets: 1, targetReps: "30 s", restSec: 0 },
      { exerciseId: "leg-swings", targetSets: 1, targetReps: "10", restSec: 0 },
      { exerciseId: "hip-circles", targetSets: 1, targetReps: "10", restSec: 0 },
      { exerciseId: "walking-lunge-with-twist", targetSets: 1, targetReps: "8", restSec: 0 },
      { exerciseId: "worlds-greatest-stretch", targetSets: 1, targetReps: "5", restSec: 0 },
      { exerciseId: "inchworm", targetSets: 1, targetReps: "6", restSec: 0 },
    ],
    createdAt: PRESET_DATE,
    updatedAt: PRESET_DATE,
  },
  {
    id: "preset-cool-down",
    name: "Cool-down",
    notes: "Hold each stretch and breathe slowly.",
    exercises: [
      { exerciseId: "standing-quad-stretch", targetSets: 1, targetReps: "30 s", restSec: 0 },
      { exerciseId: "seated-hamstring-stretch", targetSets: 1, targetReps: "30 s", restSec: 0 },
      { exerciseId: "kneeling-hip-flexor-stretch", targetSets: 1, targetReps: "30 s", restSec: 0 },
      { exerciseId: "doorway-chest-stretch", targetSets: 1, targetReps: "30 s", restSec: 0 },
      { exerciseId: "cross-body-shoulder-stretch", targetSets: 1, targetReps: "30 s", restSec: 0 },
      { exerciseId: "childs-pose", targetSets: 1, targetReps: "30 s", restSec: 0 },
    ],
    createdAt: PRESET_DATE,
    updatedAt: PRESET_DATE,
  },
];

/**
 * The weekly split Home's "Up next" rotates through (1.1-C). The other
 * presets (Bodyweight day, Warm-up, Cool-down) are picked by hand, so a
 * Cool-down never becomes "Day 4 of 6".
 */
export const SPLIT_ROUTINE_IDS = ["preset-push-day", "preset-pull-day", "preset-leg-day"] as const;

export const SPLIT_ROUTINES: readonly Routine[] = SPLIT_ROUTINE_IDS.map(
  (id) => PRESET_ROUTINES.find((routine) => routine.id === id)!
);
