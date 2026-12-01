// Google and Apple sign-in: the pure parts (which buttons show, nonces,
// friendly errors), kept apart from Firebase and the native plugin so they
// can be unit tested.

export type SocialProvider = "google" | "apple";

export const PROVIDER_NAME: Record<SocialProvider, string> = { google: "Google", apple: "Apple" };

/**
 * Which buttons the login screen shows, from NEXT_PUBLIC_SIGN_IN_PROVIDERS
 * ("google,apple"). Unset shows none, so a deploy before Firebase is set up
 * can't offer a button that fails. Apple always comes first, as Apple asks.
 */
export function enabledProviders(setting: string | undefined): SocialProvider[] {
  const wanted = new Set((setting ?? "").split(",").map((part) => part.trim().toLowerCase()));
  return (["apple", "google"] as const).filter((provider) => wanted.has(provider));
}

/** A random string for Sign in with Apple's replay protection. */
export function randomNonce(length = 32): string {
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

/** Apple gets the SHA-256 of the nonce (hex); Firebase gets the nonce itself. */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function codeOf(err: unknown): string {
  if (typeof err !== "object" || err === null) return "";
  const { code, message } = err as { code?: unknown; message?: unknown };
  return [typeof code === "string" ? code : "", typeof message === "string" ? message : ""].join(" ").toLowerCase();
}

/** The person closed the Google or Apple sheet: not an error worth showing. */
export function isCancelled(err: unknown): boolean {
  const text = codeOf(err);
  return (
    text.includes("popup-closed-by-user") ||
    text.includes("cancelled-popup-request") ||
    text.includes("user-cancelled") ||
    text.includes("canceled") ||
    text.includes("cancelled") ||
    text.includes("error 1001") // ASAuthorizationError.canceled
  );
}

export function socialErrorMessage(err: unknown, provider: SocialProvider): string {
  const text = codeOf(err);
  const name = PROVIDER_NAME[provider];
  if (text.includes("account-exists-with-different-credential")) {
    return `There's already a PowrFit account with this email. Sign in with your password, or with the way you first signed up.`;
  }
  if (text.includes("popup-blocked")) return `Your browser blocked the ${name} window. Allow pop-ups and try again.`;
  if (text.includes("network-request-failed")) return "You're offline. Connect to the internet and try again.";
  if (text.includes("operation-not-allowed")) return `${name} sign-in isn't available yet. Use your email instead.`;
  if (text.includes("user-disabled")) return "This account has been turned off. Contact support for help.";
  if (text.includes("user-mismatch")) return `That's a different ${name} account. Use the one you signed up with.`;
  return `Signing in with ${name} didn't work. Please try again.`;
}
