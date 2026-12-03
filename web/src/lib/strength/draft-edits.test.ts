import { describe, expect, it } from "vitest";

import { addExercise, finishDraft, toggleSetDone, updateSet, type WorkoutDraft } from "@/lib/strength";

// 1.1-A: editing a set's weight or reps flows down to later sets that aren't
// done and still hold the old value, so copies made by Add set don't stay
// behind.

const T0 = "2026-12-01T10:00:00.000Z";
const T1 = "2026-12-01T10:05:00.000Z";

type Numbers = { weight: number | null; reps: number | null; done?: boolean };

function draftWith(...exercises: Numbers[][]): WorkoutDraft {
  let draft: WorkoutDraft = {
    id: "w1",
    startedAt: T0,
    updatedAt: T0,
    unit: "lb",
    exercises: [],
    nextKey: 0,
  };
  for (const sets of exercises) {
    draft = addExercise(draft, "barbell-bench-press", T0);
    const last = draft.exercises.at(-1)!;
    draft = {
      ...draft,
      exercises: draft.exercises.map((exercise) =>
        exercise.key === last.key
          ? {
              ...exercise,
              sets: sets.map((set) => ({ weight: set.weight, reps: set.reps, unit: "lb" as const, done: set.done ?? false })),
            }
          : exercise
      ),
    };
  }
  return draft;
}

const numbers = (draft: WorkoutDraft, exercise = 0) =>
  draft.exercises[exercise].sets.map((set) => ("reps" in set ? [set.weight, set.reps, set.done] : null));

describe("updateSet edits flow down", () => {
  it("changes later sets that aren't done and hold the old reps", () => {
    const draft = draftWith([
      { weight: 135, reps: 10, done: true },
      { weight: 135, reps: 10, done: true },
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10 },
    ]);
    const next = updateSet(draft, "e0", 1, { reps: 12 }, T1);
    expect(numbers(next)).toEqual([
      [135, 10, true],
      [135, 12, true],
      [135, 12, false],
      [135, 12, false],
    ]);
  });

  it("never changes done sets", () => {
    const draft = draftWith([
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10, done: true },
    ]);
    const next = updateSet(draft, "e0", 1, { reps: 12 }, T1);
    expect(numbers(next)).toEqual([
      [135, 10, false],
      [135, 12, false],
      [135, 10, true],
    ]);
  });

  it("leaves sets that hold a different value or nothing", () => {
    const draft = draftWith([
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10 },
      { weight: 135, reps: 8 },
      { weight: null, reps: null },
    ]);
    const next = updateSet(draft, "e0", 1, { reps: 12 }, T1);
    expect(numbers(next)).toEqual([
      [135, 10, false],
      [135, 12, false],
      [135, 8, false],
      [null, null, false],
    ]);
  });

  it("flows weight down the same way", () => {
    const draft = draftWith([
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10, done: true },
      { weight: 135, reps: 8 },
      { weight: 145, reps: 10 },
    ]);
    const next = updateSet(draft, "e0", 0, { weight: 140 }, T1);
    expect(numbers(next)).toEqual([
      [140, 10, false],
      [140, 10, false],
      [135, 10, true],
      [140, 8, false],
      [145, 10, false],
    ]);
  });

  it("doesn't flow a cleared field down, so nothing visible is wiped", () => {
    const draft = draftWith([
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10 },
    ]);
    const next = updateSet(draft, "e0", 1, { reps: null }, T1);
    expect(numbers(next)).toEqual([
      [135, 10, false],
      [135, null, false],
      [135, 10, false],
    ]);
  });

  it("only flows weight to sets in the same unit", () => {
    let draft = draftWith([
      { weight: 100, reps: 10 },
      { weight: 100, reps: 10 },
      { weight: 100, reps: 10 },
    ]);
    draft = {
      ...draft,
      exercises: [
        {
          ...draft.exercises[0],
          sets: draft.exercises[0].sets.map((set, i) => (i === 2 ? { ...set, unit: "kg" as const } : set)),
        },
      ],
    };
    const next = updateSet(draft, "e0", 0, { weight: 105, reps: 8 }, T1);
    expect(numbers(next)).toEqual([
      [105, 8, false],
      [105, 8, false],
      [100, 8, false],
    ]);
  });

  it("never touches other exercises", () => {
    const draft = draftWith(
      [
        { weight: 135, reps: 10 },
        { weight: 135, reps: 10 },
      ],
      [
        { weight: 135, reps: 10 },
        { weight: 135, reps: 10 },
      ]
    );
    const next = updateSet(draft, "e0", 0, { reps: 12 }, T1);
    expect(numbers(next, 0)).toEqual([
      [135, 12, false],
      [135, 12, false],
    ]);
    expect(next.exercises[1]).toBe(draft.exercises[1]);
  });

  it("never mutates the draft", () => {
    const draft = draftWith([
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10 },
    ]);
    const snapshot = structuredClone(draft);
    updateSet(draft, "e0", 0, { reps: 12, weight: 140 }, T1);
    expect(draft).toEqual(snapshot);
  });

  it("follows an edit typed one key at a time (10, then 1, then 12)", () => {
    const draft = draftWith([
      { weight: 135, reps: 10, done: true },
      { weight: 135, reps: 10 },
      { weight: 135, reps: 10 },
    ]);
    const typedOne = updateSet(draft, "e0", 0, { reps: 1 }, T1);
    const typedTwelve = updateSet(typedOne, "e0", 0, { reps: 12 }, T1);
    expect(numbers(typedTwelve)).toEqual([
      [135, 12, true],
      [135, 12, false],
      [135, 12, false],
    ]);
  });

  it("keeps a done set done through the edit, so the saved workout has 12", () => {
    const draft = draftWith([{ weight: 135, reps: 10, done: true }]);
    const edited = updateSet(updateSet(draft, "e0", 0, { reps: 1 }, T1), "e0", 0, { reps: 12 }, T1);
    const log = finishDraft(edited, T1);
    expect(log.exercises[0].sets).toEqual([{ weight: 135, reps: 12, unit: "lb", done: true }]);
  });

  it("still un-ticks the edited set when its reps are cleared", () => {
    const draft = draftWith([{ weight: 135, reps: 10, done: true }]);
    const cleared = updateSet(draft, "e0", 0, { reps: null }, T1);
    expect(numbers(cleared)).toEqual([[135, null, false]]);
    // And a later tick works again once reps are back.
    const back = toggleSetDone(updateSet(cleared, "e0", 0, { reps: 12 }, T1), "e0", 0, T1);
    expect(numbers(back)).toEqual([[135, 12, true]]);
  });
});
