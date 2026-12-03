// Flexible tracking in the draft (1.1-D): bodyweight, reps only, assisted and
// timed sets. Uses setExerciseTracking on existing exercises so the tests don't
// depend on the catalog's tracking tags (ticket 1.1-C).

import { describe, expect, it } from "vitest";

import {
  addExercise,
  addSet,
  canCompleteSet,
  createDraft,
  exerciseTracking,
  finishDraft,
  logProblems,
  setExerciseTracking,
  toggleSetDone,
  updateSet,
  type DraftSet,
  type LoggedSet,
  type TrackingType,
  type WorkoutDraft,
  type WorkoutLog,
} from "@/lib/strength";

const T0 = "2026-12-01T17:00:00.000Z";
const T1 = "2026-12-01T17:05:00.000Z";
const T2 = "2026-12-01T18:00:00.000Z";

/** A draft with barbell bench press (key e0) switched to `tracking`. */
function draftWith(tracking: TrackingType, exerciseId = "barbell-bench-press"): WorkoutDraft {
  const draft = addExercise(createDraft({ id: "w1", now: T0, unit: "lb" }), exerciseId, T0);
  return setExerciseTracking(draft, "e0", tracking, T0);
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

describe("setExerciseTracking", () => {
  it.each<[TrackingType, DraftSet]>([
    ["weight", { reps: null, weight: null, unit: "lb", done: false }],
    ["bodyweight", { reps: null, weight: null, unit: "lb", done: false, load: "bodyweight" }],
    ["reps", { reps: null, weight: null, unit: "lb", done: false, load: "bodyweight" }],
    [
      "assisted",
      { reps: null, weight: null, unit: "lb", done: false, load: "assisted", assistWeight: null },
    ],
    [
      "time",
      {
        durationSec: null,
        distance: null,
        distanceUnit: "mi",
        level: null,
        floors: null,
        inclinePct: null,
        calories: null,
        done: false,
      },
    ],
  ])("%s gives the right empty set", (tracking, set) => {
    const draft = draftWith(tracking === "weight" ? "reps" : tracking);
    const switched = tracking === "weight" ? setExerciseTracking(draft, "e0", "weight", T1) : draft;
    expect(switched.exercises[0].sets).toEqual([set]);
    expect(exerciseTracking(switched.exercises[0])).toBe(tracking);
  });

  it("keeps the number of sets and clears what was typed", () => {
    let draft = addExercise(createDraft({ id: "w1", now: T0, unit: "kg" }), "barbell-bench-press", T0);
    draft = addSet(addSet(draft, "e0", T0), "e0", T0);
    draft = updateSet(draft, "e0", 0, { weight: 60, reps: 5 }, T0);
    const next = setExerciseTracking(draft, "e0", "bodyweight", T1);
    expect(next.exercises[0].tracking).toBe("bodyweight");
    expect(next.exercises[0].sets).toHaveLength(3);
    expect(next.exercises[0].sets.every((set) => !("durationSec" in set) && set.reps === null)).toBe(true);
    expect(next.updatedAt).toBe(T1);
  });

  it("is refused once a set is done", () => {
    let draft = draftWith("bodyweight");
    draft = toggleSetDone(updateSet(draft, "e0", 0, { reps: 10 }, T1), "e0", 0, T1);
    expect(setExerciseTracking(draft, "e0", "time", T2)).toBe(draft);
  });

  it("never changes a cardio machine", () => {
    const draft = addExercise(createDraft({ id: "w1", now: T0, unit: "lb" }), "treadmill", T0);
    expect(setExerciseTracking(draft, "e0", "bodyweight", T1)).toBe(draft);
    expect(exerciseTracking(draft.exercises[0])).toBe("time");
  });

  it("throws for an unknown exercise", () => {
    expect(() => setExerciseTracking(draftWith("weight"), "nope", "reps", T1)).toThrow(RangeError);
  });

  it("never mutates the draft", () => {
    const draft = deepFreeze(draftWith("weight"));
    const next = setExerciseTracking(draft, "e0", "assisted", T1);
    expect(next).not.toBe(draft);
    expect(draft.exercises[0].tracking).toBeUndefined();
  });

  it("new sets follow the exercise's tracking", () => {
    const draft = draftWith("assisted");
    const emptied = { ...draft, exercises: [{ ...draft.exercises[0], sets: [] }] };
    expect(addSet(emptied, "e0", T1).exercises[0].sets[0]).toMatchObject({ load: "assisted", assistWeight: null });
  });
});

describe("exerciseTracking without an explicit tracking (1.1-D review)", () => {
  const bench = { exerciseId: "barbell-bench-press" } as const;

  it("goes by the sets already in the draft, so drafts saved before 1.1 keep working", () => {
    const weightSet = { reps: 5, weight: 135, unit: "lb" as const, done: true };
    expect(exerciseTracking({ ...bench, sets: [weightSet] })).toBe("weight");
    expect(exerciseTracking({ ...bench, sets: [{ ...weightSet, load: "bodyweight" }] })).toBe("bodyweight");
    expect(exerciseTracking({ ...bench, sets: [{ ...weightSet, load: "assisted", assistWeight: 40 }] })).toBe(
      "assisted"
    );
    const hold = draftWith("time").exercises[0].sets[0];
    expect(exerciseTracking({ ...bench, sets: [hold] })).toBe("time");
  });

  it("uses the catalog when there are no sets", () => {
    expect(exerciseTracking({ ...bench, sets: [] })).toBe("weight");
  });

  it("finishes a pre-1.1 draft without saving a tracking", () => {
    // As 1.0 stored it: plain weight × reps, whatever the catalog says today.
    const added = addExercise(createDraft({ id: "w1", now: T0, unit: "lb" }), "plank", T0);
    const draft: WorkoutDraft = {
      ...added,
      exercises: [{ ...added.exercises[0], sets: [{ reps: 3, weight: 0, unit: "lb", done: true }] }],
    };
    const log = finishDraft(draft, T2);
    expect(log.exercises[0]).not.toHaveProperty("tracking");
    expect(log.exercises[0].sets[0]).toEqual({ reps: 3, weight: 0, unit: "lb", done: true });
  });
});

describe("canCompleteSet per load", () => {
  const base = { reps: 8, weight: null, unit: "lb" as const, done: false };

  it("needs a weight for weight × reps", () => {
    expect(canCompleteSet(base)).toBe(false);
    expect(canCompleteSet({ ...base, weight: 0 })).toBe(true);
  });

  it("needs only reps for bodyweight", () => {
    expect(canCompleteSet({ ...base, load: "bodyweight" })).toBe(true);
    expect(canCompleteSet({ ...base, reps: null, load: "bodyweight" })).toBe(false);
    expect(canCompleteSet({ ...base, reps: 0, load: "bodyweight" })).toBe(false);
  });

  it("needs reps and an assist for assisted", () => {
    expect(canCompleteSet({ ...base, load: "assisted", assistWeight: null })).toBe(false);
    expect(canCompleteSet({ ...base, load: "assisted", assistWeight: 0 })).toBe(true);
    expect(canCompleteSet({ ...base, reps: null, load: "assisted", assistWeight: 40 })).toBe(false);
  });
});

describe("updateSet with an assist", () => {
  it("sets the assist and validates it like a weight", () => {
    const draft = draftWith("assisted");
    const next = updateSet(draft, "e0", 0, { assistWeight: 40, reps: 8 }, T1);
    expect(next.exercises[0].sets[0]).toMatchObject({ assistWeight: 40, reps: 8, weight: null });
    expect(() => updateSet(draft, "e0", 0, { assistWeight: -5 }, T1)).toThrow(RangeError);
    expect(() => updateSet(draft, "e0", 0, { assistWeight: Number.NaN }, T1)).toThrow(RangeError);
  });

  it("unmarks a done assisted set when its assist is cleared", () => {
    let draft = updateSet(draftWith("assisted"), "e0", 0, { assistWeight: 40, reps: 8 }, T1);
    draft = toggleSetDone(draft, "e0", 0, T1);
    expect(draft.exercises[0].sets[0].done).toBe(true);
    draft = updateSet(draft, "e0", 0, { assistWeight: null }, T1);
    expect(draft.exercises[0].sets[0].done).toBe(false);
  });
});

describe("rest timer", () => {
  it("starts after a timed hold", () => {
    let draft = draftWith("time", "plank");
    draft = updateSet(draft, "e0", 0, { durationSec: 45 }, T1);
    const next = toggleSetDone(draft, "e0", 0, T1);
    expect(next.rest?.durationSec).toBe(90);
  });

  it("doesn't start after a treadmill set", () => {
    let draft = addExercise(createDraft({ id: "w1", now: T0, unit: "lb" }), "treadmill", T0);
    draft = updateSet(draft, "e0", 0, { durationSec: 600 }, T1);
    expect(toggleSetDone(draft, "e0", 0, T1).rest).toBeUndefined();
  });

  it("starts after a bodyweight set", () => {
    let draft = draftWith("bodyweight", "push-up");
    draft = updateSet(draft, "e0", 0, { reps: 20 }, T1);
    expect(toggleSetDone(draft, "e0", 0, T1).rest).toBeDefined();
  });
});

describe("finishDraft per kind", () => {
  function finish(draft: WorkoutDraft, patch: Parameters<typeof updateSet>[3]) {
    return finishDraft(toggleSetDone(updateSet(draft, "e0", 0, patch, T1), "e0", 0, T1), T2);
  }

  it("saves a bodyweight set with no added weight as weight 0", () => {
    const log = finish(draftWith("bodyweight", "push-up"), { reps: 20 });
    expect(log.exercises[0].tracking).toBe("bodyweight");
    expect(log.exercises[0].sets).toEqual([{ reps: 20, weight: 0, unit: "lb", done: true, load: "bodyweight" }]);
    expect(log.totals).toMatchObject({ sets: 1, reps: 20, volume: 0, cardioSec: 0 });
  });

  it("saves a bodyweight set's added weight", () => {
    const log = finish(draftWith("bodyweight", "dip"), { reps: 8, weight: 25 });
    expect(log.exercises[0].sets[0]).toEqual({ reps: 8, weight: 25, unit: "lb", done: true, load: "bodyweight" });
    expect(log.totals.volume).toBe(200);
  });

  it("saves reps only as bodyweight with tracking reps", () => {
    const log = finish(draftWith("reps", "push-up"), { reps: 12 });
    expect(log.exercises[0].tracking).toBe("reps");
    expect(log.exercises[0].sets[0]).toEqual({ reps: 12, weight: 0, unit: "lb", done: true, load: "bodyweight" });
  });

  it("saves an assisted set as weight 0 plus its assist", () => {
    const log = finish(draftWith("assisted", "assisted-pull-up"), { reps: 8, assistWeight: 40 });
    expect(log.exercises[0].tracking).toBe("assisted");
    expect(log.exercises[0].sets).toEqual([
      { reps: 8, weight: 0, unit: "lb", done: true, load: "assisted", assistWeight: 40 },
    ]);
    expect(log.totals).toMatchObject({ reps: 8, volume: 0 });
  });

  it("saves a hold as only its time, and it isn't cardio time", () => {
    const log = finish(draftWith("time", "plank"), { durationSec: 45 });
    expect(log.exercises[0].tracking).toBe("time");
    expect(log.exercises[0].sets).toEqual([{ durationSec: 45, done: true }]);
    expect(log.totals).toMatchObject({ sets: 1, reps: 0, cardioSec: 0 });
  });

  it("doesn't save tracking for weight × reps or cardio machines", () => {
    const bench = finish(draftWith("weight"), { weight: 135, reps: 5 });
    expect(bench.exercises[0]).not.toHaveProperty("tracking");
    expect(bench.exercises[0].sets[0]).toEqual({ reps: 5, weight: 135, unit: "lb", done: true });

    const treadmill = finish(
      addExercise(createDraft({ id: "w1", now: T0, unit: "lb" }), "treadmill", T0),
      { durationSec: 600 }
    );
    expect(treadmill.exercises[0]).not.toHaveProperty("tracking");
    expect(treadmill.totals.cardioSec).toBe(600);
  });

  it("keeps schemaVersion 2", () => {
    expect(finish(draftWith("assisted"), { reps: 8, assistWeight: 40 }).schemaVersion).toBe(2);
  });
});

describe("logProblems for flexible sets (history edit, 1.1-D)", () => {
  function logOf(sets: LoggedSet[]): WorkoutLog {
    const log = finishDraft(
      toggleSetDone(updateSet(draftWith("weight"), "e0", 0, { weight: 1, reps: 1 }, T1), "e0", 0, T1),
      T2
    );
    return { ...log, exercises: [{ ...log.exercises[0], sets }] };
  }

  it("needs an assist on assisted sets", () => {
    const set = { reps: 8, weight: 0, unit: "lb" as const, done: true, load: "assisted" as const };
    expect(logProblems(logOf([{ ...set, assistWeight: 40 }]))).toEqual([]);
    expect(logProblems(logOf([{ ...set, assistWeight: 0 }]))).toEqual([]);
    expect(logProblems(logOf([{ ...set, assistWeight: Number.NaN }]))).toEqual([
      "Every assisted set needs an assist weight.",
    ]);
    expect(logProblems(logOf([set]))).toEqual(["Every assisted set needs an assist weight."]);
  });

  it("says every timed set needs a time", () => {
    expect(logProblems(logOf([{ durationSec: Number.NaN, done: true }]))).toEqual([
      "Every timed set needs a time.",
    ]);
  });
});
