"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useHistoryLogs } from "./use-records";

// First-time hint at the top of the logger (1.1-B). A tester didn't know the
// clock would wait for them, or what ✓ does. Shown until "Got it", and never
// once the user has a finished workout. No yellow: Finish is the screen's
// one yellow element.

const STORAGE_KEY = "powrfit::logger-hint::v1";

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    // Storage blocked: show it, and "Got it" hides it for this session only.
    return false;
  }
}

function saveDismissed(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Same as above: the in-memory state still hides it until a reload.
  }
}

export function LoggerHint() {
  const { logs, loading } = useHistoryLogs();
  // The logger only renders on the client (after the draft loads), so reading
  // storage on first render can't cause a hydration mismatch.
  const [dismissed, setDismissed] = useState(readDismissed);

  if (loading || dismissed || logs.length > 0) return null;

  return (
    <section
      aria-labelledby="logger-hint-title"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4"
    >
      <h2 id="logger-hint-title" className="text-headline font-bold">
        How logging works
      </h2>
      <ul className="flex flex-col gap-1.5 text-footnote text-muted-foreground">
        <li>Type the weight and reps for a set.</li>
        <li>Tap ✓ when you finish it. Your rest timer starts.</li>
        <li>The workout clock starts with your first ✓, or tap Start timer.</li>
      </ul>
      <Button
        variant="secondary"
        className="self-start"
        onClick={() => {
          saveDismissed();
          setDismissed(true);
        }}
      >
        Got it
      </Button>
    </section>
  );
}
