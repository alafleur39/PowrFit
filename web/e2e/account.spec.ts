import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  confirmEmail,
  expectLabelledControls,
  expectNoSidewaysScroll,
  listDocuments,
  logSet,
  openAccountMenu,
  resetEmulators,
  signIn,
  signUp,
  signUpUnverified,
  testEmail,
} from "./helpers";

// P5-05: feedback (D30), the privacy page and deleting an account (D31).

test.beforeEach(async () => {
  await resetEmulators();
});

test("a new account must confirm its email before using the app", async ({ page, isMobile }) => {
  const email = testEmail("verify");
  await signUpUnverified(page, email);
  await expect(page.getByText(email)).toBeVisible();
  // No tabs and no app until it's confirmed, even by typing a URL.
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Progress" })).toHaveCount(0);
  await expectNoSidewaysScroll(page, "Check your email");
  await expectLabelledControls(page, "Check your email");

  await page.getByRole("button", { name: "I've confirmed it" }).click();
  await expect(page.getByText("Not confirmed yet. Tap the link in the email first.")).toBeVisible();

  await page.getByRole("button", { name: "Send it again" }).click();
  await expect(page.getByText("Sent. Check your spam folder too.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Send it again in \d+s$/ })).toBeDisabled();

  await confirmEmail(email);
  await page.getByRole("button", { name: "I've confirmed it" }).click();
  // The page they asked for opens right away.
  await expect(page.getByRole("heading", { name: "Progress", level: 1 })).toBeVisible();

  // Once confirmed, signing in goes straight to the app.
  await openAccountMenu(page, isMobile);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, email);
});

test("someone who used another person's email can back out", async ({ page }) => {
  await signUpUnverified(page, testEmail("wrong"));
  await page.getByRole("button", { name: "Use a different email" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("radio", { name: "Create account" })).toBeVisible();
});

/** Finishes the Auth emulator's pretend Google or Apple window as `email`. */
async function finishEmulatorPopup(popup: Page, email: string): Promise<void> {
  await popup.waitForLoadState();
  const field = popup.locator("#email-input");
  // The button can be clicked before the window's script is ready; try again.
  for (let attempt = 0; attempt < 5 && !(await field.isVisible()); attempt++) {
    await popup.getByRole("button", { name: /add new account/i }).click();
    await field.waitFor({ timeout: 2_000 }).catch(() => {});
  }
  await field.fill(email);
  await popup.getByRole("button", { name: /^sign in with/i }).click();
}

test("Google sign-in needs no email check, and deleting asks Google again", async ({ page }) => {
  const email = testEmail("google");
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Continue with Apple" })).toBeVisible();
  const popup = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await finishEmulatorPopup(await popup, email);
  // Google already confirmed the email: straight to the app.
  await expect(page.getByRole("heading", { name: "Home" })).toBeVisible({ timeout: 15_000 });

  await page.goto("/profile");
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete your account?" });
  await expect(dialog.getByText("To confirm, sign in with Google again.")).toBeVisible();
  await expect(dialog.getByLabel("Password")).toHaveCount(0);
  const again = page.waitForEvent("popup");
  await dialog.getByRole("button", { name: "Delete forever" }).click();
  const second = await again;
  await second.waitForLoadState();
  // The emulator lists the account already used; pick it.
  await second.getByText(email).first().click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 20_000 });
});

test("the login screen switches between sign in and create account", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  const password = page.getByLabel("Password", { exact: true });
  await expect(password).toHaveAttribute("autocomplete", "current-password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");

  await page.getByRole("radio", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(password).toHaveAttribute("autocomplete", "new-password");
  await expect(page.getByRole("button", { name: "Forgot password?" })).toHaveCount(0);
  await page.getByLabel("Email address").fill(testEmail("short"));
  await password.fill("short");
  await page.getByRole("button", { name: /^create account$/i }).click();
  await expect(page.getByText("Use at least 8 characters for your password.")).toBeVisible();
  await expectNoSidewaysScroll(page, "Login");
  await expectLabelledControls(page, "Login");
});

test("the privacy page is public and linked from login and Profile", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy", level: 1 })).toBeVisible();
  await expect(page.getByText(/No ads, no selling/)).toBeVisible();
  await expectNoSidewaysScroll(page, "Privacy");
  await expectLabelledControls(page, "Privacy");

  await signUp(page, testEmail("privacy"));
  await page.goto("/profile");
  await expect(page.getByRole("link", { name: /Send feedback/ })).toHaveAttribute(
    "href",
    "https://example.com/powrfit-feedback"
  );
  await expectNoSidewaysScroll(page, "Profile");
  await expectLabelledControls(page, "Profile");
  await page.getByRole("link", { name: /Privacy/ }).click();
  await expect(page.getByRole("heading", { name: "Privacy", level: 1 })).toBeVisible();
});

test("the support page is public and linked from login and Profile", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Support" }).click();
  await expect(page.getByRole("heading", { name: "Support", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "contact form" })).toHaveAttribute(
    "href",
    "https://example.com/powrfit-feedback"
  );
  await expect(page.getByText("How do I delete my account?")).toBeVisible();
  await expectNoSidewaysScroll(page, "Support");
  await expectLabelledControls(page, "Support");

  await signUp(page, testEmail("support"));
  await page.goto("/profile");
  await page.getByRole("link", { name: /Support/ }).click();
  await expect(page.getByRole("heading", { name: "Support", level: 1 })).toBeVisible();
});

test("deleting an account removes its data and login", async ({ page, isMobile }) => {
  const email = testEmail("delete");
  await signUp(page, email);

  // Something in every collection: a workout, a routine and a setting.
  await page.goto("/workouts");
  await page.getByRole("button", { name: "Copy and edit Push day" }).click();
  await page.getByRole("button", { name: "Save routine" }).click();
  await page.getByRole("button", { name: "Start Push day" }).first().click();
  await logSet(page, "Barbell bench press", 0, "135", "5");
  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Finish and save" }).click();
  await expect(page.locator('[data-sync-status="synced"]')).toBeVisible({ timeout: 30_000 });
  await openAccountMenu(page, isMobile);
  await page.getByRole("radio", { name: "kg" }).click();
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await listDocuments("settings")).length).toBe(1);
  expect(await listDocuments("routines")).toHaveLength(1);

  await page.goto("/profile");
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete your account?" });
  await expectNoSidewaysScroll(page, "Delete account dialog");

  await dialog.getByLabel("Password").fill("not-the-password");
  await dialog.getByRole("button", { name: "Delete forever" }).click();
  await expect(dialog.getByText("That password isn't right.")).toBeVisible();
  expect(await listDocuments("workoutLogs")).toHaveLength(1);

  await dialog.getByLabel("Password").fill(TEST_PASSWORD);
  await dialog.getByRole("button", { name: "Delete forever" }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 20_000 });
  for (const collection of ["workoutLogs", "routines", "settings"]) {
    expect(await listDocuments(collection), collection).toHaveLength(0);
  }

  // The login is gone too.
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await expect(page.getByText(/Incorrect email or password|couldn.t find an account/)).toBeVisible();
});
