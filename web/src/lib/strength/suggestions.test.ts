import { describe, expect, it } from "vitest";

import { createDraft, PRESET_ROUTINES, type DraftExercise, type LoggedSet } from "@/lib/strength";
import { repsFromTarget, setSuggestions } from "@/lib/strength/suggestions";

// 1.1-A: presets done for the first time had nothing to suggest, so ✓
// stayed disabled. The target's low end now fills in the reps.

const pushDay = PRESET_ROUTINES.find((routine) => routine.id === "preset-push-day")!;

function exercise(sets: DraftExercise["sets"], targetReps?: string): DraftExercise {
  return { key: "e0", exerciseId: "barbell-bench-press", exerciseName: "Barbell bench press", targetReps, sets };
}

const empty = (unit: "lb" | "kg" = "lb") => ({ weight: null, reps: null, unit, done: false });

describe("repsFromTarget", () => {
  it.each([
    ["12", 12],
    ["8–12", 8],
    ["8-12", 8],
    [" 6 – 8 ", 6],
    ["30 s", undefined],
    ["", undefined],
    [undefined, undefined],
    ["AMRAP", undefined],
  ])("%j gives %j", (target, reps) => {
    expect(repsFromTarget(target)).toBe(reps);
  });
});

describe("setSuggestions", () => {
  it("suggests the target's low end on a first-time preset, with no weight", () => {
    const draft = createDraft({ id: "w1", now: "2026-12-01T10:00:00.000Z", unit: "lb", routine: pushDay });
    const bench = draft.exercises[0];
    expect(bench.targetReps).toBe("6–8");
    const suggested = setSuggestions(bench, undefined);
    expect(suggested[0]).toEqual({ reps: 6 });
    expect(suggested[0]).not.toHaveProperty("weight");
    expect(suggested).toHaveLength(bench.sets.length);
  });

  it("prefers the set above over the target", () => {
    const suggested = setSuggestions(
      exercise([{ weight: 135, reps: 10, unit: "lb", done: true }, empty()], "6–8"),
      undefined
    );
    expect(suggested[1]).toEqual({ weight: 135, reps: 10 });
  });

  it("prefers last session over the target", () => {
    const last: LoggedSet[] = [{ weight: 100, reps: 9, unit: "lb", done: true }];
    const suggested = setSuggestions(exercise([empty(), empty()], "6–8"), last);
    expect(suggested[0]).toEqual({ weight: 100, reps: 9 });
    // No set 2 last time, so its last set.
    expect(suggested[1]).toEqual({ weight: 100, reps: 9 });
  });

  it("converts weight to this set's unit", () => {
    const last: LoggedSet[] = [{ weight: 100, reps: 5, unit: "kg", done: true }];
    expect(setSuggestions(exercise([empty("lb")]), last)[0]).toEqual({ weight: 220.5, reps: 5 });
    const above = setSuggestions(exercise([{ weight: 225, reps: 5, unit: "lb", done: true }, empty("kg")]), undefined);
    expect(above[1]).toEqual({ weight: 102.1, reps: 5 });
  });

  it("gives nothing when nothing is known", () => {
    expect(setSuggestions(exercise([empty()]), undefined)).toEqual([undefined]);
    expect(setSuggestions(exercise([empty()], "30 s"), [])).toEqual([undefined]);
  });

  it("gives nothing for cardio sets", () => {
    const cardio: DraftExercise = {
      key: "e1",
      exerciseId: "stair-climber",
      exerciseName: "Stair climber",
      targetReps: "12",
      sets: [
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
    };
    expect(setSuggestions(cardio, undefined)).toEqual([undefined]);
  });
});

// 1.1-A on top of 1.1-D: suggestions only come from sets with the same load,
// and the target still fills reps when nothing else does.
describe("setSuggestions with bodyweight and assisted sets", () => {
  const bodyweight = { weight: null, reps: null, unit: "lb" as const, done: false, load: "bodyweight" as const };
  const assisted = { ...bodyweight, load: "assisted" as const, assistWeight: null };

  it("ignores last session's weighted sets for a bodyweight set, then falls back to the target", () => {
    const last: LoggedSet[] = [{ weight: 135, reps: 5, unit: "lb", done: true }];
    expect(setSuggestions(exercise([bodyweight], "8–12"), last)).toEqual([{ reps: 8 }]);
  });

  it("suggests the added weight (0 when empty) from a bodyweight set above", () => {
    const above = { ...bodyweight, reps: 10 };
    expect(setSuggestions(exercise([above, bodyweight]), undefined)[1]).toEqual({ weight: 0, reps: 10 });
  });

  it("suggests the assist, not the weight, for an assisted set", () => {
    const last: LoggedSet[] = [{ weight: 0, reps: 8, unit: "lb", done: true, load: "assisted", assistWeight: 40 }];
    expect(setSuggestions(exercise([assisted]), last)).toEqual([{ weight: 40, reps: 8 }]);
  });

  it("gives nothing from a time target", () => {
    expect(setSuggestions(exercise([bodyweight], "30 s"), undefined)).toEqual([undefined]);
  });
});
