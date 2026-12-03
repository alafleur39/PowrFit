// finishDraft saves the workout clock's start as the workout's start (1.1-B).
import { describe, expect, it } from "vitest";

import {
  createDraft,
  finishDraft,
  toggleSetDone,
  updateSet,
  type WorkoutDraft,
} from "@/lib/strength";

const T0 = "2026-10-16T17:00:00.000Z";
const T1 = "2026-10-16T17:05:00.000Z";
const T2 = "2026-10-16T18:00:00.000Z";

function draftWithDoneSet(): WorkoutDraft {
  const draft: WorkoutDraft = {
    ...createDraft({ id: "w1", now: T0, unit: "lb" }),
    exercises: [
      {
        key: "e0",
        exerciseId: "barbell-bench-press",
        exerciseName: "Barbell bench press",
        sets: [{ reps: null, weight: null, unit: "lb", done: false }],
      },
    ],
    nextKey: 1,
  };
  const filled = updateSet(draft, "e0", 0, { weight: 135, reps: 8 }, T1);
  return toggleSetDone(filled, "e0", 0, T1);
}

describe("finishDraft and the workout clock", () => {
  it("saves the clock start as startedAt", () => {
    const log = finishDraft({ ...draftWithDoneSet(), clockStartedAt: T1 }, T2);
    expect(log.startedAt).toBe(T1);
    expect(log.endedAt).toBe(T2);
    expect(log).not.toHaveProperty("clockStartedAt");
  });

  it("saves draft.startedAt for a draft from before 1.1", () => {
    const legacy = draftWithDoneSet();
    delete legacy.clockStartedAt;
    expect(finishDraft(legacy, T2).startedAt).toBe(T0);
  });
});
