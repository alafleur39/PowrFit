"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Check, Trash2, Trophy } from "lucide-react";

import { useKeyboardInset } from "@/components/use-keyboard-inset";
import { canCompleteSet, type DraftStrengthSet } from "@/lib/strength";
import { haptic } from "@/lib/haptics";
import type { SetSuggestion } from "@/lib/strength/suggestions";
import { cn } from "@/lib/utils";
import { parseRepsInput, parseWeightInput } from "@/lib/workout/format";
import { valueToSend } from "@/lib/workout/number-input";

/**
 * A number field that keeps what the user is typing ("62.", "62,5") while
 * only sending valid numbers to the draft. Invalid text is flagged, not
 * silently replaced. `format` turns a value back into text (cardio times
 * show as "20:00"). An empty field is only sent when you leave it, and
 * focusing selects the text (1.1-A).
 */
export function NumberField({
  value,
  parse,
  format = String,
  onValue,
  label,
  placeholder,
  inputMode,
  onFocus,
  onBlur,
}: {
  onFocus?: () => void;
  onBlur?: () => void;
  value: number | null;
  parse: (text: string) => number | null | undefined;
  format?: (value: number) => string;
  onValue: (value: number | null) => void;
  label: string;
  placeholder?: string;
  inputMode: "decimal" | "numeric" | "text";
}) {
  const show = (shown: number | null) => (shown === null ? "" : format(shown));
  const [text, setText] = useState(show(value));
  const [lastValue, setLastValue] = useState(value);
  // Follow changes made elsewhere (for example a copied set).
  if (value !== lastValue) {
    setLastValue(value);
    if (parse(text) !== value) setText(show(value));
  }
  const invalid = parse(text) === undefined;

  // Not just a red border: an icon too, so it doesn't rely on color
  // (UI playbook Phase 6). VoiceOver hears "invalid data" from aria-invalid.
  return (
    <span className="relative block min-w-0">
      <input
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid || undefined}
        placeholder={placeholder}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          // Passing through empty while retyping keeps the last value (1.1-A).
          const decision = valueToSend(event.target.value, parse, "typing", value);
          if (decision.send) onValue(decision.value);
        }}
        onFocus={(event) => {
          // Select the text so typing "12" replaces "10" in one go (1.1-A).
          // iOS WKWebView ignores select() during a tap focus, so wait a frame.
          const input = event.currentTarget;
          requestAnimationFrame(() => {
            if (document.activeElement === input) input.setSelectionRange(0, input.value.length);
          });
          onFocus?.();
        }}
        onBlur={() => {
          // Leaving a field empty is a deliberate clear (1.1-A).
          const decision = valueToSend(text, parse, "blur", value);
          if (decision.send) {
            setText("");
            onValue(decision.value);
          } else if (!invalid) {
            setText(show(value));
          }
          onBlur?.();
        }}
        className={cn(
          "min-h-12 w-full min-w-0 scroll-mb-28 rounded-input border border-input bg-background px-3 text-center text-body tabular-nums text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          invalid && "border-danger pr-7 focus-visible:border-danger"
        )}
      />
      {invalid && (
        <AlertCircle className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-danger" aria-hidden />
      )}
    </span>
  );
}

// Moved to lib/strength/suggestions (1.1-A); re-exported so imports still work.
// `weight` is the value of the set's weight field: added weight for
// bodyweight sets, the assist for assisted ones (1.1-D).
export type { SetSuggestion };

/** How a strength set is logged (1.1-D); holds use CardioSetRow. */
export type SetRowMode = "weight" | "bodyweight" | "reps" | "assisted";

/**
 * Why ✓ can't tick a set yet, shown under the row (1.1-A). `field` is the
 * weight column's value (the assist when assisted, 1.1-D); bodyweight and
 * reps-only sets need only reps.
 */
function missingMessage(mode: SetRowMode, field: number | null, reps: number | null): string {
  const noReps = reps === null || reps < 1;
  const noField = (mode === "weight" || mode === "assisted") && field === null;
  if (mode === "assisted") {
    if (noField && noReps) return "Add the assist and reps first.";
    return noField ? "Add the assist first. Use 0 for none." : "Add your reps first.";
  }
  if (noField && noReps) return "Add weight and reps first.";
  return noField ? "Add a weight first. Use 0 for bodyweight." : "Add your reps first.";
}

/** What ✓ would fill in, read out by VoiceOver. */
function suggestionText(mode: SetRowMode, weight: number | null, repsCount: number | null, unit: string): string {
  const reps = `${repsCount} reps`;
  if (mode === "reps") return reps;
  if (mode === "assisted") return `${reps}, ${weight} ${unit} assist`;
  if (mode === "bodyweight") return weight !== null && weight > 0 ? `+${weight} ${unit} × ${reps}` : reps;
  return `${weight} ${unit} × ${reps}`;
}

const WEIGHT_STEP = { lb: 5, kg: 2.5 } as const;

const accessoryButton =
  "flex min-h-12 min-w-14 items-center justify-center rounded-input border border-border bg-surface-raised px-3 text-body font-semibold tabular-nums text-foreground";

/**
 * The bar shown while one of a set's fields is focused (UI playbook Phase 4),
 * like an iOS keyboard accessory: fixed just above the keyboard, over the tab bar and
 * rest timer, so nothing in the list moves. Steppers for the focused field,
 * and Remove set, which lives here so it's never next to ✓.
 * pointerdown is cancelled so the field keeps focus and the number pad stays up.
 */
function SetAccessory({
  title,
  less,
  more,
  amount,
  onStep,
  removeLabel,
  onRemove,
}: {
  title: string;
  /** VoiceOver names, e.g. "Take 5 lb off set 2"; they don't repeat a field's name. */
  less: string;
  more: string;
  amount: string;
  onStep: (direction: -1 | 1) => void;
  removeLabel: string;
  onRemove: () => void;
}) {
  const keepFocus = (event: React.PointerEvent) => event.preventDefault();
  // Sit on top of the keyboard, not behind it, and keep the focused field
  // above this bar (its scroll-mb leaves room).
  const keyboard = useKeyboardInset();
  useEffect(() => {
    if (keyboard > 0 && document.activeElement instanceof HTMLInputElement) {
      document.activeElement.scrollIntoView({ block: "nearest" });
    }
  }, [keyboard]);
  return (
    <div
      style={keyboard > 0 ? { bottom: keyboard } : undefined}
      className={cn(
        "type-cap fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface md:static md:col-span-full md:border-0 md:bg-transparent md:pb-0",
        keyboard === 0 && "pb-[env(safe-area-inset-bottom)]"
      )}
    >
      <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-2 md:px-0 md:py-0">
        <span className="min-w-0 flex-1 truncate text-footnote text-muted-foreground">{title}</span>
        <button type="button" onPointerDown={keepFocus} onClick={() => onStep(-1)} aria-label={less} className={accessoryButton}>
          −{amount}
        </button>
        <button type="button" onPointerDown={keepFocus} onClick={() => onStep(1)} aria-label={more} className={accessoryButton}>
          +{amount}
        </button>
        <button
          type="button"
          onPointerDown={keepFocus}
          onClick={onRemove}
          aria-label={removeLabel}
          className="ml-2 flex size-12 items-center justify-center rounded-input text-danger hover:bg-danger/10"
        >
          <Trash2 className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

// One strength set in the logger (UI playbook Phase 4). Big fields for
// sweaty thumbs; the placeholders show what you'd likely lift (the previous
// set, else last session's), and ✓ on an empty set fills those in and ticks
// it: one tap. While a field is focused, an accessory bar at the bottom has
// steppers and Remove set, so a missed ✓ can't delete anything.
// `mode` (1.1-D) decides the weight field: hidden for reps only, the added
// weight for bodyweight, the assist for assisted.
export function SetRow({
  index,
  set,
  mode = "weight",
  suggestion,
  record = false,
  onChange,
  onToggle,
  onRemove,
}: {
  index: number;
  set: DraftStrengthSet;
  mode?: SetRowMode;
  /** No longer shown here: the card header shows the target (1.1-A). */
  targetReps?: string;
  suggestion?: SetSuggestion;
  /** This set is a new personal record (P4-03). */
  record?: boolean;
  onChange: (patch: { weight?: number | null; reps?: number | null; assistWeight?: number | null }) => void;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const number = index + 1;
  const completable = canCompleteSet(set);
  // The field the weight column edits (1.1-D).
  const weightKey = mode === "assisted" ? "assistWeight" : "weight";
  const weightValue = mode === "assisted" ? (set.assistWeight ?? null) : set.weight;
  // What ✓ fills in: only empty fields, and only from what's known (1.1-A).
  // Reps-only sets have no weight field to fill (1.1-D).
  const filled = {
    field: mode === "reps" ? weightValue : (weightValue ?? suggestion?.weight ?? null),
    reps: set.reps ?? suggestion?.reps ?? null,
  };
  const fillable = !completable && canCompleteSet({ ...set, [weightKey]: filled.field, reps: filled.reps });
  const blocked = !set.done && !completable && !fillable;
  const rowRef = useRef<HTMLLIElement>(null);
  // The message from a ✓ that couldn't tick, kept only while the set is
  // unchanged, so it goes away once you type or the set is done (1.1-A).
  const [notice, setNotice] = useState<{ message: string; field: number | null; reps: number | null } | null>(null);
  // Drop it for good once the set changes, so typing and then clearing a
  // field doesn't bring an old message back.
  if (notice && (set.done || notice.field !== weightValue || notice.reps !== set.reps)) setNotice(null);
  const noticeShown = notice && !set.done && notice.field === weightValue && notice.reps === set.reps ? notice.message : null;
  const [editing, setEditing] = useState<"weight" | "reps" | null>(null);
  const step = WEIGHT_STEP[set.unit];
  const weightName =
    mode === "assisted" ? `assist in ${set.unit}` : mode === "bodyweight" ? `added weight in ${set.unit}` : `weight in ${set.unit}`;
  // What ✓ will do, for VoiceOver (a title isn't reliably read).
  const hintId = useId();
  const hint =
    set.done || completable
      ? undefined
      : fillable
        ? `Fills in ${suggestionText(mode, filled.field, filled.reps, set.unit)}`
        : missingMessage(mode, filled.field, filled.reps);

  const stepWeight = (direction: -1 | 1) => {
    const base = weightValue ?? suggestion?.weight ?? 0;
    onChange({ [weightKey]: Math.max(0, Math.round((base + direction * step) * 100) / 100) });
  };
  const stepReps = (direction: -1 | 1) => {
    const base = set.reps ?? suggestion?.reps ?? 0;
    onChange({ reps: Math.max(0, base + direction) });
  };
  const toggle = () => {
    if (set.done || completable) {
      if (!set.done) haptic("success");
      onToggle();
      return;
    }
    // Fill only the empty fields the suggestion knows. The draft's update
    // reads a ref, so onChange then onToggle in a row is safe.
    const patch: { weight?: number; assistWeight?: number; reps?: number } = {};
    if (mode !== "reps" && weightValue === null && suggestion?.weight !== undefined) patch[weightKey] = suggestion.weight;
    if (set.reps === null && suggestion?.reps !== undefined) patch.reps = suggestion.reps;
    if (Object.keys(patch).length > 0) onChange(patch);
    if (fillable) {
      haptic("success");
      onToggle();
      return;
    }
    // Never a silent, disabled button (1.1-A): iOS swallowed the tap and
    // testers thought ✓ was broken. Buzz, point at the empty field and say why.
    haptic("warning");
    const inputs = Array.from(rowRef.current?.querySelectorAll("input") ?? []);
    (inputs.find((input) => input.value === "") ?? inputs.at(-1))?.focus();
    setNotice({
      message: missingMessage(mode, filled.field, filled.reps),
      field: patch[weightKey] ?? weightValue,
      reps: patch.reps ?? set.reps,
    });
  };

  return (
    <li
      ref={rowRef}
      className={cn(
        "type-cap grid items-center gap-2 rounded-tile px-1 py-1",
        mode === "reps" ? "grid-cols-[2rem_1fr_3rem]" : "grid-cols-[2rem_1fr_1fr_3rem]",
        set.done && "bg-accent-muted"
      )}
    >
      {record ? (
        <span className="flex flex-col items-center leading-none" title="New personal record">
          <Trophy className="size-4 text-accent" aria-hidden />
          <span className="mt-0.5 text-caption font-bold text-accent">PR</span>
          <span className="sr-only">Set {number} is a new personal record</span>
        </span>
      ) : (
        <span className="text-center tabular-nums text-footnote text-muted-foreground" aria-hidden>
          {number}
        </span>
      )}
      {mode !== "reps" && (
        <NumberField
          value={weightValue}
          parse={parseWeightInput}
          onValue={(value) => onChange({ [weightKey]: value })}
          label={`Set ${number} ${weightName}`}
          placeholder={
            mode === "bodyweight"
              ? `+${suggestion?.weight ?? 0}`
              : suggestion?.weight !== undefined
                ? String(suggestion.weight)
                : "–"
          }
          inputMode="decimal"
          onFocus={() => setEditing("weight")}
          onBlur={() => setEditing((current) => (current === "weight" ? null : current))}
        />
      )}
      <NumberField
        value={set.reps}
        parse={parseRepsInput}
        onValue={(reps) => onChange({ reps })}
        label={`Set ${number} reps`}
        placeholder={suggestion?.reps !== undefined ? String(suggestion.reps) : "reps"}
        inputMode="numeric"
        onFocus={() => setEditing("reps")}
        onBlur={() => setEditing((current) => (current === "reps" ? null : current))}
      />
      <button
        type="button"
        onClick={toggle}
        aria-pressed={set.done}
        aria-label={`Set ${number} ${set.done ? "done" : "not done"}`}
        aria-describedby={hint ? hintId : undefined}
        aria-disabled={blocked || undefined}
        className={cn(
          "flex size-12 items-center justify-center rounded-tile border-2 transition-colors aria-disabled:opacity-40",
          set.done ? "border-accent bg-accent-muted text-accent" : "border-border bg-transparent hover:border-muted-foreground"
        )}
      >
        {set.done && <Check className="size-6" strokeWidth={3} aria-hidden />}
      </button>
      {hint && (
        <span id={hintId} className="sr-only">
          {hint}
        </span>
      )}
      {noticeShown && (
        <p role="status" className="col-span-full px-1 text-footnote text-foreground">
          {noticeShown}
        </p>
      )}
      {editing && (
        <SetAccessory
          title={`Set ${number} · ${
            editing === "reps"
              ? "reps"
              : mode === "assisted"
                ? `${set.unit} assist`
                : mode === "bodyweight"
                  ? `added ${set.unit}`
                  : set.unit
          }`}
          less={editing === "weight" ? `Take ${step} ${set.unit} off set ${number}` : `One rep fewer on set ${number}`}
          more={editing === "weight" ? `Add ${step} ${set.unit} to set ${number}` : `One rep more on set ${number}`}
          amount={editing === "weight" ? String(step) : "1"}
          onStep={editing === "weight" ? stepWeight : stepReps}
          removeLabel={`Remove set ${number}`}
          onRemove={() => {
            setEditing(null);
            onRemove();
          }}
        />
      )}
    </li>
  );
}
