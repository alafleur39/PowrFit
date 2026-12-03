"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Dumbbell, Plus, Timer } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { ScreenHeader } from "@/components/ui/screen-header";
import { Button } from "@/components/ui/button";
import { useActiveWorkout } from "@/components/workout/active-workout-provider";
import { Sheet } from "@/components/ui/sheet";
import { ExerciseCard } from "@/components/workout/exercise-card";
import { ExercisePicker } from "@/components/workout/exercise-picker";
import { LoggerHint } from "@/components/workout/logger-hint";
import { RestTimer } from "@/components/workout/rest-timer";
import { useNow } from "@/components/workout/use-now";
import { useRoutines } from "@/components/workout/use-routines";
import { useHistoryLogs } from "@/components/workout/use-records";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkoutSummary } from "@/components/workout/workout-summary";
import {
  PRESET_ROUTINES,
  addExercise,
  addSet,
  bestWeightsKg,
  draftSetCounts,
  draftTotals,
  lastSetsForExercise,
  removeExercise,
  setExerciseNote,
  setExerciseTracking,
  removeSet,
  toggleSetDone,
  updateSet,
  type Routine,
  type WorkoutDraft,
  type WorkoutLog,
} from "@/lib/strength";
import { formatCardioSuffix, formatWeight, plural } from "@/lib/workout/format";
import { clockLabel, clockStart } from "@/lib/workout/workout-clock";

// The live workout logger (design spec §6.5, Phase 2 P2-08 to P2-10).
export default function LogPage() {
  const { ready, draft, restoreProblem, storageProblem } = useActiveWorkout();
  // Shown in place after Finish rather than navigating away: navigating
  // would need the network, and finishing often happens offline.
  const [finishedId, setFinishedId] = useState<string | null>(null);

  if (!ready) {
    return (
      <div aria-busy className="flex flex-col gap-4 px-4 pt-4 sm:px-6">
        <span className="sr-only">Loading workout</span>
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div>
      {restoreProblem && (
        <Notice>
          We couldn&apos;t restore a saved workout on this device. It was kept aside so it isn&apos;t
          lost.
        </Notice>
      )}
      {storageProblem && (
        <Notice>
          This device isn&apos;t saving your workout (storage is full or blocked). Don&apos;t close the
          app until you finish.
        </Notice>
      )}
      {draft ? (
        <Logger draft={draft} onFinished={setFinishedId} />
      ) : finishedId ? (
        <WorkoutSummary
          logId={finishedId}
          celebrate
          top={
            <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-6">
              <p className="text-footnote font-semibold text-success">Workout saved</p>
              <Button asChild>
                <Link href="/home">Done</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <StartPanel />
      )}
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="mx-4 mt-4 flex items-start gap-2 rounded-tile border border-danger/40 bg-surface p-3 text-footnote sm:mx-6"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function RoutineButton({ routine }: { routine: Routine }) {
  const { start } = useActiveWorkout();
  return (
    <button
      type="button"
      onClick={() => start(routine)}
      className="rounded-card border border-border bg-surface p-4 text-left transition-colors hover:border-accent/60"
    >
      <span className="block text-headline font-bold text-foreground">{routine.name}</span>
      <span className="mt-1 block text-footnote text-muted-foreground">
        {routine.exercises.length} exercises
        {routine.notes ? ` · ${routine.notes}` : ""}
      </span>
    </button>
  );
}

function StartPanel() {
  const { start } = useActiveWorkout();
  const { routines } = useRoutines();

  return (
    <div>
      <ScreenHeader title="Start a workout" subtitle="Pick a routine or build one as you go." />
      <div className="flex flex-col gap-3 px-4 sm:px-6">
        {routines.length > 0 && (
          <h2 className="text-footnote font-semibold text-muted-foreground">My routines</h2>
        )}
        {routines.map(({ routine }) => (
          <RoutineButton key={routine.id} routine={routine} />
        ))}
        {routines.length > 0 && (
          <h2 className="mt-2 text-footnote font-semibold text-muted-foreground">Presets</h2>
        )}
        {PRESET_ROUTINES.map((routine) => (
          <RoutineButton key={routine.id} routine={routine} />
        ))}
        <Button
          variant="secondary"
          className="min-h-12 border-border bg-transparent text-body font-semibold text-foreground hover:bg-surface"
          onClick={() => start()}
        >
          <Plus className="size-4" aria-hidden />
          Start empty workout
        </Button>
      </div>
    </div>
  );
}

/** Last time's sets and the best weight so far for each exercise in the draft. */
function useHistoryHints(draft: WorkoutDraft) {
  const { logs: all } = useHistoryLogs();
  return useMemo(() => {
    const logs = all.filter((log) => log.id !== draft.id);
    const lastSets = new Map<string, WorkoutLog["exercises"][number]["sets"]>();
    for (const exercise of draft.exercises) {
      const last = lastSetsForExercise(logs, exercise.exerciseId);
      if (last) lastSets.set(exercise.exerciseId, last.sets);
    }
    return { lastSets, bestKg: bestWeightsKg(logs) };
  }, [all, draft.id, draft.exercises]);
}

function Logger({
  draft,
  onFinished,
}: {
  draft: WorkoutDraft;
  onFinished: (id: string) => void;
}) {
  const { update, startClock, discard, finish, unit } = useActiveWorkout();
  const now = useNow();
  const { lastSets, bestKg } = useHistoryHints(draft);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const totals = draftTotals(draft, unit);
  const counts = draftSetCounts(draft);
  const clockRunning = clockStart(draft) !== null;

  const confirmFinish = () => {
    const id = finish();
    setFinishOpen(false);
    onFinished(id);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={draft.rest ? "pb-36" : "pb-10"}>
      {draft.rest && <RestTimer rest={draft.rest} />}
      {/*
        Discard and Finish sit together at the top, by the clock (1.1-B):
        testers couldn't find Discard at the bottom. The status line gets its
        own row so the buttons never squeeze the title on a 320pt screen.
      */}
      <header className="type-cap sticky top-[env(safe-area-inset-top)] z-10 flex flex-col gap-1 border-b border-border bg-background px-4 py-3 sm:px-6 md:top-0">
        <div className="flex items-center justify-between gap-2">
          <h1 className="min-w-0 flex-1 truncate text-title3 font-bold">
            {draft.routineName ?? "Workout"}
          </h1>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              aria-label="Discard workout"
              className="px-3 whitespace-nowrap text-danger hover:text-danger"
              onClick={() => setDiscardOpen(true)}
            >
              Discard
            </Button>
            {/* Primary (yellow) only once there's something to save. */}
            <Button
              variant={counts.done > 0 ? "primary" : "secondary"}
              className="px-4 whitespace-nowrap"
              onClick={() => setFinishOpen(true)}
            >
              Finish
            </Button>
          </div>
        </div>
        {clockRunning ? (
          <p className="text-footnote text-muted-foreground">
            <span className="tabular-nums text-accent">{clockLabel(draft, now)}</span>
            {" · "}
            {plural(totals.sets, "set")} · {formatWeight(totals.volume, unit)}
            {formatCardioSuffix(totals.cardioSec)}
          </p>
        ) : (
          // The clock waits for the user (1.1-B): being timed before choosing
          // anything was "a bit of a jump scare". The first ✓ also starts it.
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-footnote text-muted-foreground">
            <span>Not started</span>
            {/* No aria-label: the name is the visible "Start timer", so voice
                control's "tap Start timer" (the hint's wording) works (1.1-B). */}
            <Button
              variant="secondary"
              className="px-4 whitespace-nowrap"
              onClick={startClock}
            >
              <Timer aria-hidden />
              Start timer
            </Button>
            <span>or tick a set</span>
          </div>
        )}
      </header>

      <div className="flex flex-col gap-3 px-4 pt-4 sm:px-6">
        <LoggerHint />
        {draft.exercises.length === 0 && (
          <EmptyState
            className="p-0 sm:p-0"
            icon={<Dumbbell />}
            title="No exercises yet"
            description="Add one to start logging sets."
            action={
              <Button onClick={() => setPickerOpen(true)}>
                <Plus aria-hidden />
                Add exercise
              </Button>
            }
          />
        )}

        {draft.exercises.map((exercise) => (
          <ExerciseCard
            key={exercise.key}
            exercise={exercise}
            unit={unit}
            lastSets={lastSets.get(exercise.exerciseId)}
            bestKg={bestKg.get(exercise.exerciseId)}
            onChangeSet={(index, patch) =>
              update((current, time) => updateSet(current, exercise.key, index, patch, time))
            }
            onToggleSet={(index) =>
              update((current, time) => toggleSetDone(current, exercise.key, index, time))
            }
            onRemoveSet={(index) =>
              update((current, time) => removeSet(current, exercise.key, index, time))
            }
            onAddSet={() => update((current, time) => addSet(current, exercise.key, time))}
            onRemove={() => update((current, time) => removeExercise(current, exercise.key, time))}
            onNoteChange={(note) =>
              update((current, time) => setExerciseNote(current, exercise.key, note, time))
            }
            onTrackingChange={(tracking) =>
              update((current, time) => setExerciseTracking(current, exercise.key, tracking, time))
            }
          />
        ))}

        {draft.exercises.length > 0 && (
          <Button variant="secondary" size="lg" onClick={() => setPickerOpen(true)}>
            <Plus aria-hidden />
            Add exercise
          </Button>
        )}
      </div>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onAdd={(ids) =>
          update((current, time) => ids.reduce((next, id) => addExercise(next, id, time), current))
        }
      />

      <Sheet
        open={finishOpen}
        title={counts.done > 0 ? "Finish workout?" : "Nothing to save yet"}
        onClose={() => setFinishOpen(false)}
        footer={
          <div className="flex flex-col gap-2">
            {counts.done > 0 ? (
              <Button className="min-h-12 text-body font-bold" onClick={confirmFinish}>
                Finish and save
              </Button>
            ) : (
              // This sheet is already the confirmation, so it discards at once
              // (1.1-B): a tester tapped Finish to stop the clock and was stuck.
              <Button
                variant="destructive"
                className="min-h-12 text-body font-bold"
                onClick={() => {
                  discard();
                  setFinishOpen(false);
                }}
              >
                Discard workout
              </Button>
            )}
            <Button
              variant="ghost"
              className="min-h-12 text-body text-foreground hover:bg-surface hover:text-foreground"
              onClick={() => setFinishOpen(false)}
            >
              Keep logging
            </Button>
          </div>
        }
      >
        {counts.done > 0 ? (
          <div className="flex flex-col gap-2 text-footnote">
            <p>
              {counts.done} {counts.done === 1 ? "set" : "sets"} done ·{" "}
              {formatWeight(totals.volume, unit)} volume{formatCardioSuffix(totals.cardioSec)}.
            </p>
            {counts.notDone > 0 && (
              <p className="font-semibold text-warning">
                {counts.notDone} unchecked {counts.notDone === 1 ? "set" : "sets"} will be
                discarded. Only checked sets are saved.
              </p>
            )}
          </div>
        ) : (
          <p className="text-footnote text-muted-foreground">
            Tick at least one set to save this workout. Or discard it to start over.
          </p>
        )}
      </Sheet>

      <Sheet
        open={discardOpen}
        title="Discard this workout?"
        onClose={() => setDiscardOpen(false)}
        footer={
          <div className="flex flex-col gap-2">
            <Button
              variant="destructive"
              className="min-h-12 text-body font-bold"
              onClick={() => {
                discard();
                setDiscardOpen(false);
              }}
            >
              Discard workout
            </Button>
            <Button
              variant="ghost"
              className="min-h-12 text-body text-foreground hover:bg-surface hover:text-foreground"
              onClick={() => setDiscardOpen(false)}
            >
              Keep logging
            </Button>
          </div>
        }
      >
        <p className="text-footnote text-muted-foreground">
          Every set in this workout will be deleted. This can&apos;t be undone.
        </p>
      </Sheet>
    </div>
  );
}
