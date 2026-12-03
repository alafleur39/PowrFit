import { expect, test } from "@playwright/test";

import { logSet, resetEmulators, signUp, testEmail } from "./helpers";

// UI playbook Phase 4, the logger: ✓ on an empty set fills in the set above
// and ticks it (one tap), and steppers nudge weight and reps.

test.beforeEach(async () => {
  await resetEmulators();
});

test("one tap repeats the last set, and steppers adjust weight and reps", async ({ page }) => {
  await signUp(page, testEmail("logger"));
  await page.getByRole("button", { name: "Start Push day" }).click();
  const bench = page.getByRole("region", { name: "Barbell bench press" });

  await logSet(page, "Barbell bench press", 0, "135", "5");
  await expect(bench.getByLabel(/^Set 2 weight/)).toHaveAttribute("placeholder", "135");

  await bench.getByRole("button", { name: "Set 2 not done" }).click();
  await expect(bench.getByRole("button", { name: "Set 2 done" })).toBeVisible();
  await expect(bench.getByLabel(/^Set 2 weight/)).toHaveValue("135");
  await expect(bench.getByLabel("Set 2 reps")).toHaveValue("5");

  await bench.getByLabel(/^Set 3 weight/).focus();
  await bench.getByRole("button", { name: "Add 5 lb to set 3" }).click();
  await expect(bench.getByLabel(/^Set 3 weight/)).toHaveValue("140");
  await bench.getByLabel("Set 3 reps").focus();
  await bench.getByRole("button", { name: "One rep fewer on set 3" }).click();
  await expect(bench.getByLabel("Set 3 reps")).toHaveValue("4");
});

// 1.1-A: on a first-time preset, typing only the weight and tapping ✓ used to
// do nothing. Now the reps fill in from the low end of the target.
test("on a first-time preset, ✓ fills reps from the target", async ({ page }) => {
  await signUp(page, testEmail("logger-target"));
  await page.getByRole("button", { name: "Start Push day" }).click();
  const bench = page.getByRole("region", { name: "Barbell bench press" });

  await expect(bench.getByText("Target: 4 × 6–8")).toBeVisible();
  await expect(bench.getByLabel("Set 1 reps")).toHaveAttribute("placeholder", "6");

  // With no weight, ✓ isn't ignored: it says why and focuses the weight.
  // force: Playwright won't tap an aria-disabled button, but a finger can.
  // A forced tap skips Playwright's waiting, so let the page transition end.
  await expect.poll(() => page.evaluate(() => !("activeViewTransition" in document && document.activeViewTransition))).toBe(true);
  await bench.getByRole("button", { name: "Set 1 not done" }).click({ force: true });
  await expect(bench.getByRole("status")).toHaveText("Add a weight first. Use 0 for bodyweight.");
  await expect(bench.getByLabel(/^Set 1 weight/)).toBeFocused();

  await bench.getByLabel(/^Set 1 weight/).fill("135");
  await bench.getByRole("button", { name: "Set 1 not done" }).click();
  await expect(bench.getByRole("button", { name: "Set 1 done" })).toBeVisible();
  await expect(bench.getByLabel("Set 1 reps")).toHaveValue("6");
});

// 1.1-B: the clock waits for the user, and Discard sits next to Finish.
test("the workout clock waits for the first set, and Discard is at the top", async ({ page }) => {
  await signUp(page, testEmail("logger-clock"));
  await page.getByRole("button", { name: "Start Push day" }).click();

  const header = page
    .locator("header")
    .filter({ has: page.getByRole("heading", { name: "Push day" }) });
  await expect(header.getByText("Not started")).toBeVisible();
  await expect(header.getByRole("button", { name: "Start timer" })).toBeVisible();

  // Discard is on screen without scrolling.
  const discard = page.getByRole("button", { name: "Discard workout" });
  await expect(discard).toBeInViewport();
  await expect(discard).toHaveText("Discard");

  // A first-time user gets the hint; Got it hides it.
  await expect(page.getByRole("heading", { name: "How logging works" })).toBeVisible();
  await page.getByRole("button", { name: "Got it" }).click();
  await expect(page.getByRole("heading", { name: "How logging works" })).toHaveCount(0);

  await logSet(page, "Barbell bench press", 0, "135", "5");
  await expect(header.getByText("Not started")).toHaveCount(0);
  await expect(header.getByRole("button", { name: "Start timer" })).toHaveCount(0);
  await expect(header.getByText(/^\d+:\d\d$/)).toBeVisible();

  // Unticking doesn't stop or reset the clock.
  const bench = page.getByRole("region", { name: "Barbell bench press" });
  await bench.getByRole("button", { name: "Set 1 done" }).click();
  await expect(header.getByText(/^\d+:\d\d$/)).toBeVisible();
  await expect(header.getByText("Not started")).toHaveCount(0);
});

// 1.1-B: Start timer starts the clock before any set is ticked.
test("Start timer starts the workout clock", async ({ page }) => {
  await signUp(page, testEmail("logger-start"));
  await page.getByRole("button", { name: "Start Push day" }).click();

  const header = page
    .locator("header")
    .filter({ has: page.getByRole("heading", { name: "Push day" }) });
  await header.getByRole("button", { name: "Start timer" }).click();
  await expect(header.getByText("Not started")).toHaveCount(0);
  await expect(header.getByText(/^\d+:\d\d$/)).toBeVisible();
});
