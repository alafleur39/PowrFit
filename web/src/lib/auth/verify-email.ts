// Friendly messages for the "Check your email" screen (email verification).

export function verifyErrorMessage(err: unknown): string {
  const code = typeof err === "object" && err !== null && "code" in err ? (err as { code?: unknown }).code : undefined;
  switch (code) {
    case "auth/too-many-requests":
      return "Too many emails sent. Wait a few minutes, then try again.";
    case "auth/network-request-failed":
      return "You're offline. Connect to the internet and try again.";
    case "auth/user-token-expired":
    case "auth/user-disabled":
    case "auth/user-not-found":
      return "Your session ended. Tap Use a different email and sign in again.";
    default:
      return "Something went wrong. Please try again.";
  }
}
