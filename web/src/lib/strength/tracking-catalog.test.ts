// Flexible tracking against the catalog's real tracking tags (1.1-D on top of
// 1.1-C). Until 1.1-C's tags are on this branch these are skipped; once it
// has merged they run, and the guard can go.

import { describe, expect, it } from "vitest";

import {
  DEFAULT_TARGET_REPS,
  DEFAULT_TARGET_TIME,
  EXERCISES,
  addExercise,
  addRoutineExercise,
  createDraft,
  exerciseTracking,
  newRoutine,
} from "@/lib/strength";

const T0 = "2026-12-01T17:00:00.000Z";
const tagged = EXERCISES.some((exercise) => exercise.id === "side-plank" && exercise.tracking === "time");

function firstSet(exerciseId: string) {
  const draft = addExercise(createDraft({ id: "w1", now: T0, unit: "lb" }), exerciseId, T0);
  return { exercise: draft.exercises[0], set: draft.exercises[0].sets[0] };
}

describe.skipIf(!tagged)("catalog tracking tags (1.1-C)", () => {
  it("starts a side plank with a timed set", () => {
    const { exercise, set } = firstSet("side-plank");
    expect(exerciseTracking(exercise)).toBe("time");
    expect(set).toMatchObject({ durationSec: null, done: false });
    expect(EXERCISES.find((item) => item.id === "side-plank")?.perSide).toBe(true);
  });

  it("starts a push-up as bodyweight", () => {
    const { exercise, set } = firstSet("push-up");
    expect(exerciseTracking(exercise)).toBe("bodyweight");
    expect(set).toEqual({ reps: null, weight: null, unit: "lb", done: false, load: "bodyweight" });
  });

  it("starts an assisted pull-up as assisted", () => {
    const { exercise, set } = firstSet("assisted-pull-up");
    expect(exerciseTracking(exercise)).toBe("assisted");
    expect(set).toEqual({ reps: null, weight: null, unit: "lb", done: false, load: "assisted", assistWeight: null });
  });

  it("leaves barbell bench press as weight × reps", () => {
    const { exercise, set } = firstSet("barbell-bench-press");
    expect(exerciseTracking(exercise)).toBe("weight");
    expect(set).toEqual({ reps: null, weight: null, unit: "lb", done: false });
  });

  it("keeps a draft saved before 1.1 as weight × reps, even for a now-timed exercise", () => {
    // A plank started in 1.0 and resumed after the update holds weight sets.
    const { exercise } = firstSet("side-plank");
    const stale = { ...exercise, sets: [{ reps: 3, weight: 0, unit: "lb" as const, done: true }] };
    expect(exerciseTracking(stale)).toBe("weight");
  });

  it("gives timed exercises a time target in routines", () => {
    let routine = newRoutine({ id: "r1", now: T0 });
    routine = addRoutineExercise(routine, "side-plank", T0);
    routine = addRoutineExercise(routine, "push-up", T0);
    expect(routine.exercises.map((item) => item.targetReps)).toEqual([DEFAULT_TARGET_TIME, DEFAULT_TARGET_REPS]);
  });
});
