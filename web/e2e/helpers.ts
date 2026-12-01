import { readFileSync } from "node:fs";

import { expect, type Page } from "@playwright/test";

// Talks to the local Firebase emulators (demo-powrfit) over their REST APIs.
const PROJECT = "demo-powrfit";
const FIRESTORE = "http://127.0.0.1:8080";
const AUTH = "http://127.0.0.1:9099";

/** Deletes every document and every account in the emulators. */
export async function resetEmulators(): Promise<void> {
  const responses = await Promise.all([
    fetch(`${FIRESTORE}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, {
      method: "DELETE",
    }),
    fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" }),
  ]);
  for (const response of responses) expect(response.ok).toBe(true);
}

/** Replaces the emulator's Firestore rules (to force a rejected save). */
export async function setFirestoreRules(rules: string): Promise<void> {
  const response = await fetch(`${FIRESTORE}/emulator/v1/projects/${PROJECT}:securityRules`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: rules }] } }),
  });
  expect(response.ok).toBe(true);
}

/** All workoutLogs documents in the emulator, across users (admin view). */
export async function listWorkoutLogs(): Promise<{ path: string; fields: Record<string, unknown> }[]> {
  return listDocuments("workoutLogs");
}

/** All documents in collections named `collectionId`, across users (admin view). */
export async function listDocuments(
  collectionId: string
): Promise<{ path: string; fields: Record<string, unknown> }[]> {
  const response = await fetch(
    `${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
      body: JSON.stringify({
        structuredQuery: { from: [{ collectionId, allDescendants: true }] },
      }),
    }
  );
  expect(response.ok).toBe(true);
  const rows = (await response.json()) as { document?: { name: string; fields: Record<string, unknown> } }[];
  return rows.flatMap((row) => (row.document ? [{ path: row.document.name, fields: row.document.fields }] : []));
}

let counter = 0;
/** A unique emulator-only email for this run. */
export function testEmail(label: string): string {
  counter += 1;
  return `${label}-${Date.now()}-${counter}@powrfit.test`;
}

export const TEST_PASSWORD = "emulator-only-7Kq2";

/**
 * Fills the login form and submits it, then waits for Home. Typing before
 * React hydrates the page can be wiped when it takes over the inputs; the
 * form then says a field is empty, so fill it in and submit again.
 */
async function submitLogin(page: Page, email: string, button: RegExp): Promise<void> {
  await page.goto("/login");
  const emptyField = page.getByText("Enter both email and password to continue.");
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
    await page.getByRole("button", { name: button }).click();
    const home = page.getByRole("heading", { name: "Home" });
    await expect(emptyField.or(home).first()).toBeVisible({ timeout: 15_000 });
    if (!(await emptyField.isVisible())) break;
  }
  await expect(page).toHaveURL(/\/home$/);
}

/**
 * Fills the login form and creates the account. It lands on "Check your
 * email" (email verification) without confirming it.
 */
export async function signUpUnverified(page: Page, email: string): Promise<void> {
  await page.goto("/login");
  const emptyField = page.getByText("Enter both email and password to continue.");
  const verify = page.getByRole("heading", { name: "Check your email" });
  for (let attempt = 0; attempt < 3; attempt++) {
    // The login screen opens on Sign in; switch it to Create account.
    await page.getByRole("radio", { name: "Create account" }).click();
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
    await page.getByRole("button", { name: /^create account$/i }).click();
    await expect(emptyField.or(verify).first()).toBeVisible({ timeout: 15_000 });
    if (!(await emptyField.isVisible())) break;
  }
  await expect(verify).toBeVisible();
}

/** Taps the confirmation link the Auth emulator "sent" to `email`. */
export async function confirmEmail(email: string): Promise<void> {
  let link: string | undefined;
  for (let attempt = 0; attempt < 20 && !link; attempt++) {
    const response = await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`);
    expect(response.ok).toBe(true);
    const { oobCodes = [] } = (await response.json()) as {
      oobCodes?: { email: string; requestType: string; oobLink: string }[];
    };
    link = oobCodes.filter((code) => code.email === email && code.requestType === "VERIFY_EMAIL").at(-1)?.oobLink;
    if (!link) await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!link) throw new Error(`No confirmation email for ${email}`);
  expect((await fetch(link)).ok).toBe(true);
}

/** Creates an account through the login page, confirms the email and waits for Home. */
export async function signUp(page: Page, email: string): Promise<void> {
  await signUpUnverified(page, email);
  await confirmEmail(email);
  await page.getByRole("button", { name: "I've confirmed it" }).click();
  await expect(page.getByRole("heading", { name: "Home" })).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/home$/);
}

export async function signIn(page: Page, email: string): Promise<void> {
  await submitLogin(page, email, /^sign in$/i);
}

/** Fills set `index` (0-based) of the exercise card named `exercise` and ticks it. */
export async function logSet(
  page: Page,
  exercise: string,
  index: number,
  weight: string,
  reps: string
): Promise<void> {
  const card = page.getByRole("region", { name: exercise });
  const n = index + 1;
  await card.getByLabel(new RegExp(`^Set ${n} weight`)).fill(weight);
  await card.getByLabel(`Set ${n} reps`).fill(reps);
  await card.getByRole("button", { name: `Set ${n} not done` }).click();
  await expect(card.getByRole("button", { name: `Set ${n} done` })).toBeVisible();
}

/** Puts the project's real rules (web/firestore.rules) back on the emulator. */
export async function restoreFirestoreRules(): Promise<void> {
  await setFirestoreRules(readFileSync("firestore.rules", "utf8"));
}

/**
 * Opens where the unit switch and Sign out live: Profile on phones (no top
 * bar since UI playbook Phase 3), the account menu from the desktop sidebar.
 */
export async function openAccountMenu(page: Page, isMobile: boolean): Promise<void> {
  if (isMobile) {
    await page.getByRole("link", { name: "Profile" }).click();
    await expect(page.getByRole("heading", { name: "Profile", level: 1 })).toBeVisible();
    return;
  }
  await page.getByRole("button", { name: /@powrfit\.test/ }).click();
  await expect(page.getByRole("dialog", { name: "Account" })).toBeVisible();
}

/** Fails if the page is wider than the screen. */
export async function expectNoSidewaysScroll(page: Page, label: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, `${label} scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);
}

/** Fails if a visible button, link, input or select has no accessible name. */
export async function expectLabelledControls(page: Page, label: string) {
  const unlabelled = await page.evaluate(() =>
    Array.from(document.querySelectorAll("button, a[href], input, select"))
      .filter((element) => {
        const el = element as HTMLElement;
        if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") return false;
        const name =
          el.getAttribute("aria-label") ||
          el.getAttribute("aria-labelledby") ||
          el.textContent?.trim() ||
          (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ||
          el.getAttribute("title");
        return !name;
      })
      .map((el) => el.outerHTML.slice(0, 120))
  );
  expect(unlabelled, `${label} has unlabelled controls`).toEqual([]);
}
