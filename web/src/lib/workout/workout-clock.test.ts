import { describe, expect, it } from "vitest";

import { createDraft, toggleSetDone, updateSet, type WorkoutDraft } from "@/lib/strength";
import { autoStartClock, clockLabel, clockStart, startClock } from "@/lib/workout/workout-clock";

const T0 = "2026-10-16T17:00:00.000Z";
const T1 = "2026-10-16T17:05:00.000Z";
const T2 = "2026-10-16T17:10:00.000Z";

function draftWithOneSet(): WorkoutDraft {
  return {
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
}

function tick(draft: WorkoutDraft, now: string): WorkoutDraft {
  const filled = updateSet(draft, "e0", 0, { weight: 135, reps: 8 }, now);
  return toggleSetDone(filled, "e0", 0, now);
}

function legacyDraft(): WorkoutDraft {
  const draft = createDraft({ id: "w1", now: T0, unit: "lb" });
  delete draft.clockStartedAt;
  return draft;
}

describe("clockStart", () => {
  it("is null for a new draft", () => {
    expect(clockStart(createDraft({ id: "w1", now: T0, unit: "lb" }))).toBeNull();
  });

  it("returns clockStartedAt once started", () => {
    const draft = { ...createDraft({ id: "w1", now: T0, unit: "lb" }), clockStartedAt: T1 };
    expect(clockStart(draft)).toBe(T1);
  });

  it("treats a draft saved before 1.1 as started at startedAt", () => {
    expect(clockStart(legacyDraft())).toBe(T0);
  });
});

describe("startClock", () => {
  it("starts a stopped clock without changing the input", () => {
    const draft = createDraft({ id: "w1", now: T0, unit: "lb" });
    const started = startClock(draft, T1);
    expect(started.clockStartedAt).toBe(T1);
    expect(started.updatedAt).toBe(T1);
    expect(started.startedAt).toBe(T0);
    expect(draft.clockStartedAt).toBeNull();
    expect(draft.updatedAt).toBe(T0);
  });

  it("does nothing when the clock is already running", () => {
    const started = startClock(createDraft({ id: "w1", now: T0, unit: "lb" }), T1);
    expect(startClock(started, T2)).toBe(started);
  });

  it("does nothing for a legacy draft", () => {
    const legacy = legacyDraft();
    expect(startClock(legacy, T1)).toBe(legacy);
  });
});

describe("autoStartClock", () => {
  it("waits until a set is done", () => {
    const draft = draftWithOneSet();
    expect(autoStartClock(draft, T1)).toBe(draft);
    const filled = updateSet(draft, "e0", 0, { weight: 135, reps: 8 }, T1);
    expect(clockStart(autoStartClock(filled, T1))).toBeNull();
  });

  it("starts on the first ticked set, and an untick doesn't reset it", () => {
    const ticked = autoStartClock(tick(draftWithOneSet(), T1), T1);
    expect(ticked.clockStartedAt).toBe(T1);
    const unticked = autoStartClock(toggleSetDone(ticked, "e0", 0, T2), T2);
    expect(unticked.exercises[0].sets[0].done).toBe(false);
    expect(unticked.clockStartedAt).toBe(T1);
  });

  it("keeps the first start when the clock is already running", () => {
    const ticked = autoStartClock(tick(draftWithOneSet(), T1), T1);
    expect(autoStartClock(ticked, T2)).toBe(ticked);
  });
});

describe("clockLabel", () => {
  it("shows Not started and then the running time", () => {
    const draft = createDraft({ id: "w1", now: T0, unit: "lb" });
    expect(clockLabel(draft, Date.parse(T2))).toBe("Not started");
    const started = startClock(draft, T1);
    expect(clockLabel(started, Date.parse(T1) + 42_000)).toBe("0:42");
  });
});
