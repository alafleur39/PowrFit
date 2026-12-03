import { describe, expect, it } from "vitest";

import {
  formatCardioMinutes,
  formatCardioSet,
  formatCardioTime,
  formatDuration,
  formatElapsed,
  formatSetsLine,
  formatWeight,
  formatWeightAmount,
  plural,
  parseDecimalInput,
  parseDurationInput,
  parseHoldInput,
  parseRepsInput,
  parseWeightInput,
  weekStart,
} from "./format";

const START = "2026-10-16T17:00:00.000Z";
const at = (seconds: number) => Date.parse(START) + seconds * 1000;

describe("formatElapsed", () => {
  it.each([
    [0, "0:00"],
    [65, "1:05"],
    [754, "12:34"],
    [3723, "1:02:03"],
    [-5, "0:00"],
  ])("%d s → %s", (seconds, expected) => {
    expect(formatElapsed(START, at(seconds))).toBe(expected);
  });
});

describe("formatDuration", () => {
  it.each([
    ["2026-10-16T17:36:00.000Z", "36 min"],
    ["2026-10-16T18:00:00.000Z", "1 h"],
    ["2026-10-16T18:05:00.000Z", "1 h 5 min"],
  ])("to %s → %s", (end, expected) => {
    expect(formatDuration(START, end)).toBe(expected);
  });
});

describe("formatWeight", () => {
  it("rounds to the step and groups thousands", () => {
    expect(formatWeight(135, "lb")).toBe("135 lb");
    expect(formatWeight(62.5, "kg")).toBe("62.5 kg");
    expect(formatWeight(3824.62, "lb")).toBe("3,824.6 lb");
  });
});

describe("formatSetsLine", () => {
  it("lists sets as weight × reps in the display unit", () => {
    const sets = [
      { reps: 6, weight: 135, unit: "lb" as const, done: true },
      { reps: 5, weight: 60, unit: "kg" as const, done: true },
    ];
    expect(formatSetsLine(sets, "lb")).toBe("135 × 6, 132.3 × 5");
    expect(formatSetsLine(sets, "kg")).toBe("61.2 × 6, 60 × 5");
  });
});

describe("parseWeightInput", () => {
  it.each([
    ["", null],
    ["  ", null],
    ["135", 135],
    ["62.5", 62.5],
    ["62,5", 62.5],
    [".5", 0.5],
    ["0", 0],
  ])("%j → %j", (text, expected) => {
    expect(parseWeightInput(text)).toBe(expected);
  });

  it.each(["-5", "abc", "1e3", "5000", "1.2.3"])("rejects %j", (text) => {
    expect(parseWeightInput(text)).toBeUndefined();
  });
});

describe("parseRepsInput", () => {
  it.each([
    ["", null],
    ["8", 8],
    ["0", 0],
  ])("%j → %j", (text, expected) => {
    expect(parseRepsInput(text)).toBe(expected);
  });

  it.each(["2.5", "-1", "x", "5000"])("rejects %j", (text) => {
    expect(parseRepsInput(text)).toBeUndefined();
  });
});

describe("weekStart", () => {
  it("returns Monday 00:00 local time", () => {
    const friday = new Date(2026, 9, 16, 15, 30);
    expect(weekStart(friday)).toEqual(new Date(2026, 9, 12));
    const monday = new Date(2026, 9, 12, 0, 1);
    expect(weekStart(monday)).toEqual(new Date(2026, 9, 12));
    const sunday = new Date(2026, 9, 18, 23, 59);
    expect(weekStart(sunday)).toEqual(new Date(2026, 9, 12));
  });
});

describe("plural", () => {
  it("says 1 set and 2 sets", () => {
    expect(plural(1, "set")).toBe("1 set");
    expect(plural(0, "set")).toBe("0 sets");
    expect(plural(2, "exercise")).toBe("2 exercises");
    expect(plural(3, "person", "people")).toBe("3 people");
  });
});

describe("formatWeightAmount", () => {
  it("is formatWeight without the unit", () => {
    expect(formatWeightAmount(1140, "lb")).toBe("1,140");
    expect(formatWeight(1140, "lb")).toBe("1,140 lb");
  });
});

describe("cardio", () => {
  it("formats times and totals", () => {
    expect(formatCardioTime(1200)).toBe("20:00");
    expect(formatCardioTime(2730)).toBe("45:30");
    expect(formatCardioTime(3900)).toBe("1:05:00");
    expect(formatCardioMinutes(1530)).toBe("26 min");
    expect(formatCardioMinutes(3900)).toBe("1 h 5 min");
  });

  it("formats a cardio set, leaving out what wasn't entered", () => {
    expect(formatCardioSet({ durationSec: 1200, level: 8, floors: 95, calories: 210, done: true })).toBe(
      "20:00 · level 8 · 95 floors · 210 cal"
    );
    expect(
      formatCardioSet({ durationSec: 900, distance: 1.5, distanceUnit: "mi", inclinePct: 3, done: true })
    ).toBe("15:00 · 1.5 mi · 3% incline");
    expect(formatSetsLine([{ durationSec: 600, floors: 1, done: true }], "lb")).toBe("10:00 · 1 floor");
  });

  it("parses minutes, m:ss and h:mm:ss", () => {
    expect(parseDurationInput("")).toBeNull();
    expect(parseDurationInput("20")).toBe(1200);
    expect(parseDurationInput("12.5")).toBe(750);
    expect(parseDurationInput("20:30")).toBe(1230);
    expect(parseDurationInput("1:05:00")).toBe(3900);
    expect(parseDurationInput("0")).toBeUndefined();
    expect(parseDurationInput("20:75")).toBeUndefined();
    expect(parseDurationInput("abc")).toBeUndefined();
    expect(parseDurationInput("25:00:00")).toBeUndefined();
  });

  it("parses optional decimal stats up to a limit", () => {
    expect(parseDecimalInput("", 40)).toBeNull();
    expect(parseDecimalInput("3,5", 40)).toBe(3.5);
    expect(parseDecimalInput("41", 40)).toBeUndefined();
  });
});

describe("flexible tracking (1.1-D)", () => {
  it("shows bodyweight sets as reps, or + added weight", () => {
    expect(
      formatSetsLine(
        [
          { reps: 12, weight: 0, unit: "lb", done: true, load: "bodyweight" },
          { reps: 1, weight: 0, unit: "lb", done: true, load: "bodyweight" },
        ],
        "lb"
      )
    ).toBe("12 reps, 1 rep");
    expect(formatSetsLine([{ reps: 8, weight: 25, unit: "lb", done: true, load: "bodyweight" }], "lb")).toBe(
      "+25 lb × 8"
    );
    expect(formatSetsLine([{ reps: 8, weight: 10, unit: "kg", done: true, load: "bodyweight" }], "lb")).toBe(
      "+22 lb × 8"
    );
  });

  it("shows assisted sets with their assist, in the display unit", () => {
    expect(
      formatSetsLine([{ reps: 8, weight: 0, unit: "lb", done: true, load: "assisted", assistWeight: 40 }], "lb")
    ).toBe("8 reps, 40 lb assist");
    expect(
      formatSetsLine([{ reps: 8, weight: 0, unit: "kg", done: true, load: "assisted", assistWeight: 20 }], "lb")
    ).toBe("8 reps, 44.1 lb assist");
  });

  it("shows holds as a time and weight × reps as before", () => {
    expect(formatSetsLine([{ durationSec: 45, done: true }], "lb")).toBe("0:45");
    expect(formatSetsLine([{ reps: 5, weight: 135, unit: "lb", done: true }], "lb")).toBe("135 × 5");
  });

  it("parses a hold: a plain number is seconds", () => {
    expect(parseHoldInput("45")).toBe(45);
    expect(parseHoldInput(" 30 ")).toBe(30);
    expect(parseHoldInput("1:30")).toBe(90);
    expect(parseHoldInput("0:45")).toBe(45);
    expect(parseHoldInput("1:00:00")).toBe(3600);
    expect(parseHoldInput("3600")).toBe(3600);
    expect(parseHoldInput("")).toBeNull();
    expect(parseHoldInput("0")).toBeUndefined();
    expect(parseHoldInput("0:00")).toBeUndefined();
    expect(parseHoldInput("3601")).toBeUndefined();
    expect(parseHoldInput("1:75")).toBeUndefined();
    expect(parseHoldInput("12.5")).toBeUndefined();
    expect(parseHoldInput("abc")).toBeUndefined();
  });
});
