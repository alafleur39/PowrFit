"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list-row";
import { useActiveWorkout } from "@/components/workout/active-workout-provider";
import { Sheet } from "@/components/ui/sheet";
import { deleteAccount } from "@/lib/account";
import { PROVIDER_NAME, isCancelled } from "@/lib/auth/social";
import { signInMethod } from "@/lib/auth/social-sign-in";
import { errorCode } from "@/lib/workout/sync-status";

function message(code: string | undefined): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "That password isn't right.";
    case "auth/user-mismatch":
      return "That's a different account. Use the one you signed in with.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups and try again.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a few minutes, then try again.";
    case "auth/network-request-failed":
    case "unavailable":
      return "Deleting needs a connection. Connect to the internet and try again.";
    default:
      return "Something went wrong, and your account wasn't deleted. Please try again.";
  }
}

// "Delete account" (P5-05, D31). Asks for the password (Google and Apple
// accounts sign in with them again), which confirms the choice and gives
// Firebase the recent sign-in it requires. Signing out
// afterwards happens on its own: the app sends a signed-out user to login.
export function DeleteAccount() {
  const { user } = useAuth();
  const { clearDevice } = useActiveWorkout();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const method = user ? signInMethod(user) : "password";

  const close = () => {
    setOpen(false);
    setPassword("");
    setError(null);
  };

  const confirm = async () => {
    if (!user) return;
    if (method === "password" && password === "") {
      setError("Enter your password to confirm.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(user, method === "password" ? { password } : { provider: method }, clearDevice);
    } catch (err) {
      setBusy(false);
      if (isCancelled(err)) return;
      console.error("Deleting the account failed", err);
      setError(message(errorCode(err)));
    }
  };

  return (
    <>
      <ListRow
        variant="destructive"
        icon={<Trash2 />}
        title="Delete account"
        description="Removes your workouts, routines, settings and login for good."
        onClick={() => setOpen(true)}
      />

      <Sheet
        open={open}
        title="Delete your account?"
        onClose={busy ? () => undefined : close}
        footer={
          <div className="flex gap-3">
            <Button variant="secondary" className="min-h-12 flex-1" disabled={busy} onClick={close}>
              Keep it
            </Button>
            <Button variant="destructive" size="lg" className="flex-1" loading={busy} onClick={confirm}>
              Delete forever
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-footnote text-muted-foreground">
            This deletes your workouts, routines and settings, and your login, on every device. It
            can&apos;t be undone.
          </p>
          {method === "password" ? (
            <label className="flex flex-col gap-1.5">
              <span className="text-footnote font-medium">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={busy}
                className="min-h-11 w-full rounded-input border border-input bg-background px-3 text-body text-foreground focus-visible:border-ring focus-visible:outline-none"
              />
            </label>
          ) : (
            <p className="text-footnote text-muted-foreground">To confirm, sign in with {PROVIDER_NAME[method]} again.</p>
          )}
          {error && (
            <p role="alert" className="text-footnote text-danger">
              {error}
            </p>
          )}
        </div>
      </Sheet>
    </>
  );
}
