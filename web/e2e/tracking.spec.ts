import { expect, type Page, test } from "@playwright/test";

import { listWorkoutLogs, logSet, resetEmulators, signUp, testEmail } from "./helpers";

// Flexible tracking (1.1-D): "Track by" switches an exercise to bodyweight
// (reps only, added weight optional) or a held time typed in seconds. Saved
// as schemaVersion 2 with additive fields, so the live 1.0 app still reads it.

test.beforeEach(async () => {
  await resetEmulators();
});

async function addExercise(page: Page, search: string, name: RegExp) {
  await page.getByRole("button", { name: "Add exercise" }).click();
  const picker = page.getByRole("dialog", { name: "Add exercises" });
  await picker.getByPlaceholder("Search exercises").fill(search);
  await picker.getByRole("checkbox", { name }).click();
  await picker.getByRole("button", { name: /^Add/ }).click();
}

async function trackBy(page: Page, exercise: string, option: string) {
  const card = page.getByRole("region", { name: exercise });
  await card.getByRole("button", { name: new RegExp(`^Track by: .*, ${exercise}$`) }).click();
  const sheet = page.getByRole("dialog", { name: "Track by" });
  const radio = sheet.getByRole("radio", { name: new RegExp(`^${option}`) });
  // Already tracked this way (catalog tag, 1.1-C): just close the sheet.
  if (await radio.isChecked()) await sheet.getByRole("button", { name: "Close" }).last().click();
  else await radio.check();
  await expect(sheet).toBeHidden();
  await expect(card.getByRole("button", { name: `Track by: ${option}, ${exercise}` })).toBeVisible();
}

test("a push-up switched to Bodyweight ticks with only reps", async ({ page }) => {
  await signUp(page, testEmail("tracking-bodyweight"));
  await page.getByRole("button", { name: "Start Push day" }).click();
  await logSet(page, "Barbell bench press", 0, "135", "8");

  await addExercise(page, "push-up", /^Push-up/);
  await trackBy(page, "Push-up", "Bodyweight");

  const card = page.getByRole("region", { name: "Push-up" });
  await expect(card.getByText("Added (lb)")).toBeVisible();
  await expect(card.getByLabel("Set 1 added weight in lb")).toHaveAttribute("placeholder", "+0");
  await card.getByLabel("Set 1 reps").fill("20");
  await card.getByRole("button", { name: "Set 1 not done" }).click();
  await expect(card.getByRole("button", { name: "Set 1 done" })).toBeVisible();

  // Ticked sets lock the tracking.
  await card.getByRole("button", { name: /^Track by: .*, Push-up$/ }).click();
  const sheet = page.getByRole("dialog", { name: "Track by" });
  await expect(sheet.getByText("Untick this exercise's sets to change how you track it.")).toBeVisible();
  await expect(sheet.getByRole("radio", { name: /^Time/ })).toBeDisabled();
  await sheet.getByRole("button", { name: "Close" }).last().click();

  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Finish and save" }).click();
  await expect(page.getByText("Workout saved")).toBeVisible();
  await expect(page.getByText("20 reps", { exact: true })).toBeVisible();

  // "Workout saved" shows before the server has it (offline-first); wait for it.
  await expect.poll(async () => (await listWorkoutLogs()).length, { timeout: 15_000 }).toBe(1);
  const [log] = await listWorkoutLogs();
  const json = JSON.stringify(log.fields);
  expect(json).toContain('"schemaVersion":{"integerValue":"2"}');
  expect(json).toContain('"load":{"stringValue":"bodyweight"}');
  expect(json).toContain('"tracking":{"stringValue":"bodyweight"}');
});

test("a plank is logged in seconds and isn't cardio", async ({ page }) => {
  await signUp(page, testEmail("tracking-plank"));
  await page.getByRole("button", { name: "Start Push day" }).click();
  await logSet(page, "Barbell bench press", 0, "135", "8");

  await addExercise(page, "plank", /^Plank/);
  await trackBy(page, "Plank", "Time");

  const card = page.getByRole("region", { name: "Plank" });
  const time = card.getByLabel("Plank set 1 time in seconds");
  await expect(time).toHaveAttribute("placeholder", "sec");
  await time.fill("45");
  await card.getByRole("button", { name: "Set 1 not done" }).click();
  await expect(card.getByRole("button", { name: "Set 1 done" })).toBeVisible();
  // Holds rest like any set; only cardio machines skip the timer.
  await expect(page.getByRole("region", { name: "Rest timer" })).toBeVisible();
  await expect(page.getByText(/min cardio/)).toHaveCount(0);

  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Finish and save" }).click();
  await expect(page.getByText("Workout saved")).toBeVisible();
  await expect(page.getByText("0:45", { exact: true })).toBeVisible();

  // "Workout saved" shows before the server has it (offline-first); wait for it.
  await expect.poll(async () => (await listWorkoutLogs()).length, { timeout: 15_000 }).toBe(1);
  const [log] = await listWorkoutLogs();
  const json = JSON.stringify(log.fields);
  expect(json).toContain('"durationSec":{"integerValue":"45"}');
  expect(json).toContain('"tracking":{"stringValue":"time"}');
  expect(json).toContain('"cardioSec":{"integerValue":"0"}');
});
