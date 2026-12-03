// When a number field sends its text to the draft (1.1-A).
//
// Testers editing reps from 10 to 12 deleted "10" first. The field sent
// null while it was empty, which un-ticked the done set, and typing "12"
// didn't tick it again, so the edit was dropped when the workout was saved.
// Now an empty field only counts once you leave it: deliberately clearing a
// field still clears it, but passing through empty while retyping doesn't.

export type SendDecision = { send: true; value: number | null } | { send: false };

/**
 * Whether the field should send a value now. `parse` gives null for empty
 * text and undefined for text that isn't a valid number. While typing, only
 * valid numbers are sent. On blur, an empty field sends null if it still
 * holds a value.
 */
export function valueToSend(
  text: string,
  parse: (text: string) => number | null | undefined,
  phase: "typing" | "blur",
  current: number | null
): SendDecision {
  const parsed = parse(text);
  if (phase === "typing") {
    return parsed === undefined || parsed === null ? { send: false } : { send: true, value: parsed };
  }
  return parsed === null && current !== null ? { send: true, value: null } : { send: false };
}
