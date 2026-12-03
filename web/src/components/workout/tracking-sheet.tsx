"use client";

import { TRACKING_TYPES, type TrackingType } from "@/lib/strength";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

// "Track by" (1.1-D): how one exercise's sets are logged in this workout.
// A tester asked for more flexible tracking: push-ups without typing 0,
// planks in seconds, assisted pull-ups whose assist isn't counted as load.
// The radios are neutral, not yellow: Finish is the screen's one yellow
// element (DESIGN_RULES).

/** Short names, used on the card's "Track by" button too. */
export const TRACKING_LABELS: Record<TrackingType, string> = {
  weight: "Weight × reps",
  bodyweight: "Bodyweight",
  reps: "Reps only",
  assisted: "Assisted",
  time: "Time",
};

const DESCRIPTIONS: Record<TrackingType, string> = {
  weight: "Weight and reps, like a barbell or machine",
  bodyweight: "Reps, plus extra weight if you add it",
  reps: "Just reps, with no weight",
  assisted: "Reps, plus how much the machine helps",
  time: "How long you hold it, in seconds",
};

export function TrackingSheet({
  open,
  exerciseName,
  tracking,
  locked,
  onChange,
  onClose,
}: {
  open: boolean;
  exerciseName: string;
  tracking: TrackingType;
  /** A set is ticked: switching would throw it away, so it's blocked. */
  locked: boolean;
  onChange: (tracking: TrackingType) => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} title="Track by" onClose={onClose}>
      <fieldset disabled={locked}>
        <legend className="sr-only">How to track {exerciseName}</legend>
        {locked && (
          <p className="mb-3 text-footnote text-muted-foreground">
            Untick this exercise&apos;s sets to change how you track it.
          </p>
        )}
        <div className="flex flex-col gap-2">
          {TRACKING_TYPES.map((option) => {
            const selected = option === tracking;
            return (
              <label
                key={option}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-tile border px-3 py-2",
                  selected ? "border-foreground bg-surface" : "border-border",
                  locked && "cursor-not-allowed opacity-50"
                )}
              >
                <input
                  type="radio"
                  name="tracking"
                  value={option}
                  checked={selected}
                  onChange={() => {
                    onChange(option);
                    onClose();
                  }}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-ring/40",
                    selected ? "border-foreground" : "border-muted-foreground"
                  )}
                >
                  {selected && <span className="size-2.5 rounded-full bg-foreground" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-body font-semibold text-foreground">{TRACKING_LABELS[option]}</span>
                  <span className="block text-footnote text-muted-foreground">{DESCRIPTIONS[option]}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </Sheet>
  );
}
