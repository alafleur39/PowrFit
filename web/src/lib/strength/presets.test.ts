import { describe, expect, it } from "vitest";

import { EXERCISES, PRESET_ROUTINES, SPLIT_ROUTINES, trackingOf } from "@/lib/strength";

const catalogIds = new Set(EXERCISES.map((exercise) => exercise.id));
const catalog = new Map(EXERCISES.map((exercise) => [exercise.id, exercise]));

describe("PRESET_ROUTINES", () => {
  it("offers push, pull and leg days, then bodyweight, warm-up and cool-down (1.1-C)", () => {
    expect(PRESET_ROUTINES.map((routine) => routine.name)).toEqual([
      "Push day",
      "Pull day",
      "Leg day",
      "Bodyweight day",
      "Warm-up",
      "Cool-down",
    ]);
  });

  it("has unique ids, all prefixed so they can't clash with user routines", () => {
    const ids = PRESET_ROUTINES.map((routine) => routine.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^preset-[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(PRESET_ROUTINES.map((routine) => [routine.name, routine] as const))(
    "%s uses only catalog exercises, each once",
    (_name, routine) => {
      const ids = routine.exercises.map((exercise) => exercise.exerciseId);
      for (const id of ids) expect(catalogIds, id).toContain(id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThanOrEqual(5);
    }
  );

  it("has whole-number set targets, rep targets like 10 or 8–12 and time targets like 30 s", () => {
    for (const routine of PRESET_ROUTINES) {
      for (const { exerciseId, targetSets, targetReps, restSec } of routine.exercises) {
        expect(Number.isInteger(targetSets) && targetSets > 0, exerciseId).toBe(true);
        // Stretch routines move straight on, so 0 is allowed (1.1-C).
        if (restSec !== undefined) expect(Number.isInteger(restSec) && restSec >= 0, exerciseId).toBe(true);

        if (trackingOf(catalog.get(exerciseId)) === "time") {
          const match = /^(\d+) s$/.exec(targetReps ?? "");
          expect(match, `${exerciseId}: ${targetReps}`).not.toBeNull();
          expect(Number(match![1])).toBeGreaterThan(0);
          continue;
        }
        const match = /^(\d+)(?:–(\d+))?$/.exec(targetReps ?? "");
        expect(match, `${exerciseId}: ${targetReps}`).not.toBeNull();
        const [, low, high] = match!;
        expect(Number(low)).toBeGreaterThan(0);
        if (high) expect(Number(high)).toBeGreaterThan(Number(low));
      }
    }
  });

  it("builds Warm-up from dynamic stretches and Cool-down from static ones, with no rest", () => {
    const routine = (id: string) => PRESET_ROUTINES.find((item) => item.id === id)!;
    for (const [id, kind] of [
      ["preset-warm-up", "dynamic"],
      ["preset-cool-down", "static"],
    ] as const) {
      for (const exercise of routine(id).exercises) {
        expect(catalog.get(exercise.exerciseId)?.stretch, exercise.exerciseId).toBe(kind);
        expect(exercise.restSec).toBe(0);
      }
    }
  });

  it("rotates only the push / pull / legs split on Home", () => {
    expect(SPLIT_ROUTINES.map((routine) => routine.id)).toEqual([
      "preset-push-day",
      "preset-pull-day",
      "preset-leg-day",
    ]);
    for (const routine of SPLIT_ROUTINES) expect(PRESET_ROUTINES).toContain(routine);
  });

  it("matches the approved Pull and Leg day targets", () => {
    const targets = (id: string) =>
      PRESET_ROUTINES.find((routine) => routine.id === id)!.exercises.map(
        (exercise) => `${exercise.exerciseId} ${exercise.targetSets}×${exercise.targetReps}`
      );

    expect(targets("preset-pull-day")).toEqual([
      "barbell-row 4×6",
      "lat-pulldown 4×10",
      "one-arm-dumbbell-row 3×12",
      "reverse-fly-machine 3×12",
      "machine-preacher-curl 4×12",
      "hammer-curl 3×15",
    ]);
    expect(targets("preset-leg-day")).toEqual([
      "barbell-back-squat 3×10",
      "romanian-deadlift 3×8–12",
      "bulgarian-split-squat 3×10–15",
      "lying-leg-curl 3×10",
      "leg-extension 3×10",
      "dumbbell-calf-raise 3×10–15",
    ]);
  });
});
