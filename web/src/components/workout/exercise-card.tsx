"use client";

import { useCallback, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";

import {
  EXERCISES,
  beatsBest,
  convertWeight,
  exerciseTracking,
  isCardioSet,
  isDraftCardioSet,
  roundWeight,
  type DraftExercise,
  type DraftSetPatch,
  type DraftStrengthSet,
  type LoggedSet,
  type StrengthSet,
  type TrackingType,
  type WeightUnit,
} from "@/lib/strength";
import { cn } from "@/lib/utils";
import { formatSetsLine } from "@/lib/workout/format";
import { CardioSetRow } from "./cardio-set-row";
import { ExerciseNote } from "./exercise-note";
import { SetRow, type SetRowMode, type SetSuggestion } from "./set-row";
import { TRACKING_LABELS, TrackingSheet } from "./tracking-sheet";

const CARDIO_FIELDS = new Map(
  EXERCISES.flatMap((exercise) => (exercise.cardio ? [[exercise.id, exercise.cardio.fields] as const] : []))
);

const PER_SIDE = new Set(EXERCISES.filter((exercise) => exercise.perSide).map((exercise) => exercise.id));

/**
 * How a draft set's weight field works (1.1-D), from the set's own shape so a
 * set always edits what it holds. A bodyweight set under "reps" tracking hides
 * the field.
 */
function setMode(set: DraftStrengthSet, tracking: TrackingType): SetRowMode {
  if (set.load === "assisted") return "assisted";
  if (set.load === "bodyweight") return tracking === "reps" ? "reps" : "bodyweight";
  return "weight";
}

/** The column captions for each tracking (1.1-D); "each side" for perSide exercises. */
function columnLabels(tracking: TrackingType, unit: WeightUnit, perSide: boolean): string[] {
  const side = perSide ? " each side" : "";
  switch (tracking) {
    case "bodyweight":
      return [`Added (${unit})`, `Reps${side}`];
    case "reps":
      return [`Reps${side}`];
    case "assisted":
      return [`Assist (${unit})`, `Reps${side}`];
    case "time":
      return [`Time${side}`];
    default:
      return [`Weight (${unit})`, `Reps${side}`];
  }
}

/** The number in a set's weight field: the assist, or an added weight (empty is 0). */
function fieldValue(set: Pick<DraftStrengthSet, "weight" | "load" | "assistWeight">): number | null {
  if (set.load === "assisted") return set.assistWeight ?? null;
  if (set.load === "bodyweight") return set.weight ?? 0;
  return set.weight;
}

/**
 * The set to mark as a PR (D22): the heaviest finished set, if it beats the
 * best from earlier workouts. -1 when there isn't one. Assisted sets never
 * count (1.1-D); bodyweight sets count by added weight, so none is never a PR.
 */
function recordIndex(exercise: DraftExercise, bestKg: number | undefined): number {
  let index = -1;
  let heaviest = -1;
  exercise.sets.forEach((set, i) => {
    if (!set.done || isDraftCardioSet(set) || set.weight === null || set.load === "assisted") return;
    const kg = convertWeight(set.weight, set.unit, "kg");
    if (kg > heaviest) {
      heaviest = kg;
      index = i;
    }
  });
  if (index === -1) return -1;
  const set = exercise.sets[index];
  if (isDraftCardioSet(set)) return -1;
  return beatsBest({ weight: set.weight ?? 0, unit: set.unit }, bestKg) ? index : -1;
}

/**
 * What ✓ fills in for each set: the set above it in this workout if it has
 * both numbers, else last session's set in the same place (or its last set),
 * converted to this set's unit. Only sets with the same load are used, and
 * an assisted set's suggestion is its assist (1.1-D).
 */
function suggestions(exercise: DraftExercise, lastSets: readonly LoggedSet[] | undefined): (SetSuggestion | undefined)[] {
  return exercise.sets.map((set, index) => {
    if (isDraftCardioSet(set)) return undefined;
    const convert = (value: number, unit: WeightUnit) => roundWeight(convertWeight(value, unit, set.unit), set.unit);
    const above = exercise.sets[index - 1];
    if (above && !isDraftCardioSet(above) && above.load === set.load && above.reps !== null) {
      const value = fieldValue(above);
      if (value !== null) return { weight: convert(value, above.unit), reps: above.reps };
    }
    const previous = (lastSets ?? []).filter(
      (item): item is StrengthSet => !isCardioSet(item) && item.load === set.load
    );
    const last = previous[index] ?? previous.at(-1);
    if (!last) return undefined;
    const value = fieldValue(last);
    if (value === null) return undefined;
    return { weight: convert(value, last.unit), reps: last.reps };
  });
}

export function ExerciseCard({
  exercise,
  lastSets,
  bestKg,
  unit,
  onChangeSet,
  onToggleSet,
  onRemoveSet,
  onAddSet,
  onRemove,
  onNoteChange,
  onTrackingChange,
}: {
  exercise: DraftExercise;
  lastSets: readonly LoggedSet[] | undefined;
  /** Heaviest earlier set of this exercise in kg; undefined if never done. */
  bestKg?: number;
  unit: WeightUnit;
  onChangeSet: (index: number, patch: DraftSetPatch) => void;
  onToggleSet: (index: number) => void;
  onRemoveSet: (index: number) => void;
  onAddSet: () => void;
  onRemove: () => void;
  onNoteChange: (note: string) => void;
  /** "Track by" (1.1-D); ignored once a set is ticked. */
  onTrackingChange: (tracking: TrackingType) => void;
}) {
  const record = recordIndex(exercise, bestKg);
  const suggested = suggestions(exercise, lastSets);
  const cardioFields = CARDIO_FIELDS.get(exercise.exerciseId);
  const tracking = exerciseTracking(exercise);
  const labels = columnLabels(tracking, unit, PER_SIDE.has(exercise.exerciseId));
  const locked = exercise.sets.some((set) => set.done);
  const [trackingOpen, setTrackingOpen] = useState(false);
  // Stable, so the sheet's focus effect doesn't re-run on every render.
  const closeTracking = useCallback(() => setTrackingOpen(false), []);
  return (
    <section
      aria-label={exercise.exerciseName}
      className="rounded-card border border-border bg-surface p-3 sm:p-4"
    >
      <div className="flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 className="break-words text-body font-bold text-foreground">{exercise.exerciseName}</h2>
          {lastSets && lastSets.length > 0 && (
            <p className="mt-0.5 text-footnote text-muted-foreground">
              Last: <span className="tabular-nums">{formatSetsLine(lastSets, unit)}</span>
            </p>
          )}
          {!cardioFields && (
            <button
              type="button"
              onClick={() => setTrackingOpen(true)}
              aria-haspopup="dialog"
              // Starts with the visible text so Voice Control's "Tap Track by" works.
              aria-label={`Track by: ${TRACKING_LABELS[tracking]}, ${exercise.exerciseName}`}
              className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-input px-1 text-footnote font-medium text-muted-foreground hover:bg-surface-raised hover:text-foreground"
            >
              Track by: <span className="text-foreground">{TRACKING_LABELS[tracking]}</span>
              <ChevronDown className="size-4" aria-hidden />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${exercise.exerciseName}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-input text-muted-foreground hover:bg-surface-raised hover:text-danger"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>

      {cardioFields || tracking === "time" ? (
        <div
          className="mt-3 type-cap grid grid-cols-[2rem_1fr_3rem_2.75rem] gap-2 px-1 text-caption font-medium text-muted-foreground"
          aria-hidden
        >
          <span className="text-center">Set</span>
          <span className="text-center">{cardioFields ? "Time" : labels[0]}</span>
          <span className="text-center">Done</span>
          <span />
        </div>
      ) : (
        <div
          className={cn(
            "mt-3 type-cap grid gap-2 px-1 text-caption font-medium text-muted-foreground",
            labels.length === 1 ? "grid-cols-[2rem_1fr_3rem]" : "grid-cols-[2rem_1fr_1fr_3rem]"
          )}
          aria-hidden
        >
          <span className="text-center">Set</span>
          {labels.map((label) => (
            <span key={label} className="text-center">
              {label}
            </span>
          ))}
          <span className="text-center">Done</span>
        </div>
      )}
      <ol className="mt-1 flex flex-col gap-1">
        {exercise.sets.map((set, index) =>
          isDraftCardioSet(set) ? (
            <CardioSetRow
              key={index}
              index={index}
              set={set}
              exerciseName={exercise.exerciseName}
              fields={cardioFields ?? []}
              hold={!cardioFields}
              onChange={(patch) => onChangeSet(index, patch)}
              onToggle={() => onToggleSet(index)}
              onRemove={() => onRemoveSet(index)}
            />
          ) : (
            <SetRow
              key={index}
              index={index}
              set={set}
              mode={setMode(set, tracking)}
              targetReps={exercise.targetReps}
              suggestion={suggested[index]}
              record={index === record}
              onChange={(patch) => onChangeSet(index, patch)}
              onToggle={() => onToggleSet(index)}
              onRemove={() => onRemoveSet(index)}
            />
          )
        )}
      </ol>

      <button
        type="button"
        onClick={onAddSet}
        className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-tile text-footnote font-semibold text-accent hover:bg-surface-raised"
      >
        <Plus className="size-4" aria-hidden />
        Add set
      </button>

      <ExerciseNote exerciseName={exercise.exerciseName} note={exercise.note} onChange={onNoteChange} />

      {!cardioFields && (
        <TrackingSheet
          open={trackingOpen}
          exerciseName={exercise.exerciseName}
          tracking={tracking}
          locked={locked}
          onChange={onTrackingChange}
          onClose={closeTracking}
        />
      )}
    </section>
  );
}
