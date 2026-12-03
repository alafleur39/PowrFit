import { describe, expect, it } from "vitest";

import { parseRepsInput } from "@/lib/workout/format";
import { valueToSend } from "@/lib/workout/number-input";

// 1.1-A: deleting "10" to type "12" used to send null mid-edit and un-tick
// the set. Empty only counts once you leave the field.

describe("valueToSend", () => {
  describe("while typing", () => {
    it("doesn't send an empty field", () => {
      expect(valueToSend("", parseRepsInput, "typing", 10)).toEqual({ send: false });
      expect(valueToSend("", parseRepsInput, "typing", null)).toEqual({ send: false });
    });

    it("sends a valid number", () => {
      expect(valueToSend("12", parseRepsInput, "typing", 10)).toEqual({ send: true, value: 12 });
      expect(valueToSend("1", parseRepsInput, "typing", null)).toEqual({ send: true, value: 1 });
    });

    it("doesn't send invalid text", () => {
      expect(valueToSend("abc", parseRepsInput, "typing", 10)).toEqual({ send: false });
    });
  });

  describe("on blur", () => {
    it("clears a field left empty that still had a value", () => {
      expect(valueToSend("", parseRepsInput, "blur", 10)).toEqual({ send: true, value: null });
    });

    it("sends nothing when the field was already empty", () => {
      expect(valueToSend("", parseRepsInput, "blur", null)).toEqual({ send: false });
    });

    it("sends nothing for a number, which was sent while typing", () => {
      expect(valueToSend("12", parseRepsInput, "blur", 12)).toEqual({ send: false });
    });

    it("sends nothing for invalid text, which stays flagged", () => {
      expect(valueToSend("abc", parseRepsInput, "blur", 10)).toEqual({ send: false });
    });
  });
});
