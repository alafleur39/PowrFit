import { describe, expect, it } from "vitest";

import {
  EQUIPMENT,
  EXERCISES,
  MECHANICS,
  MUSCLE_GROUPS,
  STRETCH_KINDS,
  TRACKING_TYPES,
  searchExercises,
  trackingOf,
} from "@/lib/strength";

const names = (list: { name: string }[]) => list.map((exercise) => exercise.name);

describe("EXERCISES catalog", () => {
  it("has the 52 exercises approved under D7, 2 added for presets, 71 for more gyms, 11 cardio and 41 in 1.1", () => {
    expect(EXERCISES).toHaveLength(177);
    expect(EXERCISES.filter((exercise) => exercise.cardio)).toHaveLength(11);
    expect(EXERCISES.filter((exercise) => exercise.stretch === "dynamic")).toHaveLength(7);
    expect(EXERCISES.filter((exercise) => exercise.stretch === "static")).toHaveLength(10);
  });

  it("uses only known tracking and stretch values (1.1-C)", () => {
    for (const exercise of EXERCISES) {
      if (exercise.tracking !== undefined) expect(TRACKING_TYPES, exercise.id).toContain(exercise.tracking);
      if (exercise.stretch !== undefined) expect(STRETCH_KINDS, exercise.id).toContain(exercise.stretch);
    }
  });

  it("logs every stretch by reps or time", () => {
    for (const exercise of EXERCISES.filter((item) => item.stretch)) {
      expect(["reps", "time"], exercise.id).toContain(exercise.tracking);
    }
  });

  it("only marks an exercise per side when it is tracked by reps, bodyweight or time", () => {
    for (const exercise of EXERCISES.filter((item) => item.perSide)) {
      expect(["reps", "bodyweight", "time"], exercise.id).toContain(trackingOf(exercise));
    }
  });

  it("tracks the 1.0 bodyweight exercises as agreed for 1.1", () => {
    const tracking = (id: string) => trackingOf(EXERCISES.find((exercise) => exercise.id === id));
    expect(tracking("pull-up")).toBe("bodyweight");
    expect(tracking("burpee")).toBe("reps");
    expect(tracking("plank")).toBe("time");
    expect(tracking("assisted-pull-up")).toBe("assisted");
    expect(tracking("barbell-bench-press")).toBe("weight");
    expect(tracking("seated-dip-machine")).toBe("weight");
  });

  it("has unique, kebab-case ids", () => {
    const ids = EXERCISES.map((exercise) => exercise.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("derives each id from its name", () => {
    for (const exercise of EXERCISES) {
      const slug = exercise.name
        .toLowerCase()
        .replace(/'/g, "")
        .replace(/[^a-z0-9]+/g, "-");
      expect(exercise.id).toBe(slug);
    }
  });

  it("has unique names", () => {
    const lower = EXERCISES.map((exercise) => exercise.name.toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });

  it("uses only enum values", () => {
    for (const exercise of EXERCISES) {
      expect(MUSCLE_GROUPS).toContain(exercise.primaryMuscle);
      for (const muscle of exercise.secondaryMuscles) expect(MUSCLE_GROUPS).toContain(muscle);
      expect(EQUIPMENT).toContain(exercise.equipment);
      expect(MECHANICS).toContain(exercise.mechanic);
    }
  });

  it("never lists the primary muscle as secondary, or a muscle twice", () => {
    for (const { primaryMuscle, secondaryMuscles } of EXERCISES) {
      expect(secondaryMuscles).not.toContain(primaryMuscle);
      expect(new Set(secondaryMuscles).size).toBe(secondaryMuscles.length);
    }
  });

  it("covers every muscle group and equipment type", () => {
    const muscles = new Set(EXERCISES.map((exercise) => exercise.primaryMuscle));
    const equipment = new Set(EXERCISES.map((exercise) => exercise.equipment));
    expect([...muscles].sort()).toEqual([...MUSCLE_GROUPS].sort());
    expect([...equipment].sort()).toEqual([...EQUIPMENT].sort());
  });
});

describe("searchExercises", () => {
  it("returns everything, sorted by name, for an empty query", () => {
    const all = searchExercises("");
    expect(all).toHaveLength(EXERCISES.length);
    expect(names(all)).toEqual([...names([...EXERCISES])].sort((a, b) => a.localeCompare(b, "en")));
    expect(searchExercises("   ")).toHaveLength(EXERCISES.length);
  });

  it("matches partial names regardless of case", () => {
    expect(names(searchExercises("SQUAT"))).toEqual([
      "Barbell back squat",
      "Bodyweight squat",
      "Bulgarian split squat",
      "Front squat",
      "Goblet squat",
      "Hack squat",
      "Jump squat",
      "Pistol squat",
      "Smith machine squat",
    ]);
    expect(names(searchExercises("pulld"))).toEqual(["Close-grip lat pulldown", "Lat pulldown", "Straight-arm pulldown"]);
  });

  it("matches every word in any order", () => {
    expect(names(searchExercises("press bench"))).toEqual([
      "Barbell bench press",
      "Close-grip bench press",
      "Decline barbell bench press",
      "Dumbbell bench press",
      "Incline barbell bench press",
      "Smith machine bench press",
    ]);
  });

  it("ignores punctuation", () => {
    expect(names(searchExercises("pull up"))).toEqual(["Assisted pull-up", "Inverted row", "Pull-up"]);
    expect(names(searchExercises("farmers"))).toEqual(["Farmer's carry"]);
    expect(names(searchExercises("farmer’s"))).toEqual(["Farmer's carry"]);
  });

  it("filters by primary muscle", () => {
    const calves = searchExercises("", { muscle: "calves" });
    expect(names(calves)).toEqual([
      "Dumbbell calf raise",
      "Leg press calf raise",
      "Seated calf raise",
      "Smith machine calf raise",
      "Standing calf raise",
      "Wall calf stretch",
    ]);
  });

  it("filters by equipment", () => {
    expect(names(searchExercises("", { equipment: "kettlebell" }))).toEqual([
      "Goblet squat",
      "Kettlebell clean and press",
      "Kettlebell swing",
    ]);
  });

  it("combines query and filters", () => {
    expect(names(searchExercises("curl", { muscle: "biceps", equipment: "dumbbell" }))).toEqual([
      "Concentration curl",
      "Dumbbell curl",
      "Hammer curl",
      "Incline dumbbell curl",
    ]);
    expect(names(searchExercises("", { muscle: "chest", equipment: "machine" }))).toEqual([
      "Incline machine chest press",
      "Machine chest press",
      "Pec deck",
      "Smith machine bench press",
      "Smith machine incline press",
    ]);
  });

  it("finds cardio machines by their other names", () => {
    expect(names(searchExercises("stairmaster"))).toEqual(["Stair climber"]);
    expect(names(searchExercises("assault"))).toEqual(["Air bike"]);
    expect(names(searchExercises("rower"))).toEqual(["Rowing machine"]);
    expect(names(searchExercises("cross trainer"))).toEqual(["Elliptical"]);
  });

  it("finds what testers typed (1.1-C)", () => {
    expect(names(searchExercises("pectoral fly"))).toEqual(["Cable fly", "Dumbbell fly", "Pec deck"]);
    expect(names(searchExercises("rear delt"))).toEqual([
      "Bent-over reverse fly",
      "Cable rear delt fly",
      "Reverse fly machine",
    ]);
    expect(names(searchExercises("triceps dips"))).toEqual(["Bench dip", "Dip"]);
    expect(names(searchExercises("6 way"))).toEqual(["Dumbbell 6-way shoulder raise"]);
    expect(names(searchExercises("side plank"))).toEqual(["Side plank"]);
  });

  it("finds every stretch by the word stretch, and by warm up or cool down", () => {
    const stretches = searchExercises("stretch");
    expect(stretches.length).toBeGreaterThanOrEqual(17);
    for (const exercise of EXERCISES.filter((item) => item.stretch)) expect(stretches).toContain(exercise);
    expect(searchExercises("warm up")).toHaveLength(7);
    expect(searchExercises("cool down")).toHaveLength(10);
  });

  it("drops one trailing s from longer words, so plurals match", () => {
    expect(names(searchExercises("planks"))).toEqual(["Plank", "Side plank"]);
    expect(names(searchExercises("dips"))).toEqual(names(searchExercises("dip")));
    expect(names(searchExercises("raises"))).toEqual(names(searchExercises("raise")));
    // "press" becomes "pres", which still matches every press.
    expect(names(searchExercises("press"))).toContain("Overhead press");
    // A 3-letter plural loses its "s" only as a whole word: "push ups" finds
    // every push-up, and "abs" skips the "ab" in "Cable" and "abduction".
    expect(names(searchExercises("push ups"))).toEqual(names(searchExercises("push up")));
    expect(names(searchExercises("push ups"))).toContain("Push-up");
    expect(names(searchExercises("sit ups"))).toEqual(["Decline sit-up"]);
    expect(names(searchExercises("abs"))).toEqual(["Ab crunch machine", "Ab wheel rollout"]);
    expect(searchExercises("ab").length).toBeGreaterThan(2);
  });

  it("returns [] when nothing matches", () => {
    expect(searchExercises("zercher")).toEqual([]);
    expect(searchExercises("", { muscle: "calves", equipment: "band" })).toEqual([]);
  });

  it("does not reorder the catalog", () => {
    const before = EXERCISES.map((exercise) => exercise.id);
    searchExercises("");
    expect(EXERCISES.map((exercise) => exercise.id)).toEqual(before);
  });
});
