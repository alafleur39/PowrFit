"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { verifyErrorMessage } from "@/lib/auth/verify-email";

/** Seconds before "Send it again" works again, so it can't flood an inbox. */
const RESEND_COOLDOWN = 60;

// Email verification: until the signed-in email is confirmed, the app shows
// this instead of the tabs, so nobody can use an account made with someone
// else's email. It checks again whenever PowrFit comes back to the front
// (after tapping the link in Mail).
export function VerifyEmail() {
  const router = useRouter();
  const { user, refreshVerification, resendVerification, signOut } = useAuth();
  const [busy, setBusy] = useState<"check" | "resend" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((left) => left - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Quiet check when PowrFit is opened again: no message if it's not done yet.
  const quietCheck = useCallback(() => {
    if (document.visibilityState === "visible") refreshVerification().catch(() => {});
  }, [refreshVerification]);

  useEffect(() => {
    document.addEventListener("visibilitychange", quietCheck);
    window.addEventListener("focus", quietCheck);
    return () => {
      document.removeEventListener("visibilitychange", quietCheck);
      window.removeEventListener("focus", quietCheck);
    };
  }, [quietCheck]);

  const check = async () => {
    setBusy("check");
    setError(null);
    setNotice(null);
    try {
      const verified = await refreshVerification();
      if (!verified) setError("Not confirmed yet. Tap the link in the email first.");
    } catch (err) {
      setError(verifyErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const resend = async () => {
    setBusy("resend");
    setError(null);
    setNotice(null);
    try {
      await resendVerification();
      setNotice("Sent. Check your spam folder too.");
      setCooldown(RESEND_COOLDOWN);
    } catch (err) {
      setError(verifyErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const useAnotherEmail = async () => {
    await signOut();
    router.replace("/login");
  };

  return (
    <main className="flex flex-1 items-center justify-center px-4 pt-[calc(--spacing(10)+env(safe-area-inset-top))] pb-10">
      <section aria-labelledby="verify-title" className="flex w-full max-w-sm flex-col items-center text-center">
        <MailCheck className="size-12 text-muted-foreground" aria-hidden />
        <h1 id="verify-title" className="mt-4 text-title1 font-bold">
          Check your email
        </h1>
        <p className="mt-2 text-body text-muted-foreground">
          We sent a link to <span className="font-semibold text-foreground break-all">{user?.email}</span>. Tap it to
          confirm it&apos;s your email, then come back here.
        </p>

        {error && (
          <p role="alert" className="mt-4 text-footnote text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-4 text-footnote text-success">
            {notice}
          </p>
        )}

        <div className="mt-6 flex w-full flex-col gap-3">
          <Button size="lg" block loading={busy === "check"} disabled={busy !== null} onClick={check}>
            I&apos;ve confirmed it
          </Button>
          <Button
            variant="secondary"
            size="lg"
            block
            className="tabular-nums"
            loading={busy === "resend"}
            disabled={busy !== null || cooldown > 0}
            onClick={resend}
          >
            {cooldown > 0 ? `Send it again in ${cooldown}s` : "Send it again"}
          </Button>
          <button
            type="button"
            onClick={useAnotherEmail}
            disabled={busy !== null}
            className="min-h-11 text-footnote font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
          >
            Use a different email
          </button>
        </div>
      </section>
    </main>
  );
}
