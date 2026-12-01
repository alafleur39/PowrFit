"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { SocialButtons } from "@/components/auth/social-buttons";
import { PowrFitLogo } from "@/components/powrfit-logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { enabledProviders, isCancelled, socialErrorMessage, type SocialProvider } from "@/lib/auth/social";

const emailRegex = /\S+@\S+\.\S+/;
/** New passwords: Firebase allows 6, but 8 is the usual minimum. */
const MIN_PASSWORD = 8;
const PROVIDERS = enabledProviders(process.env.NEXT_PUBLIC_SIGN_IN_PROVIDERS);

type Mode = "signIn" | "signUp";
const MODES = [
  { value: "signIn", label: "Sign in" },
  { value: "signUp", label: "Create account" },
] as const;

// Ported from the Expo app's Login.tsx — same friendly error mapping.
function mapFirebaseError(code: string | undefined): string {
  switch (code) {
    case "auth/email-already-in-use":
      return "That email is already registered. Try signing in instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Incorrect email or password. Please try again.";
    case "auth/user-not-found":
      return "We couldn’t find an account with that email.";
    case "auth/weak-password":
      return `Choose a stronger password (at least ${MIN_PASSWORD} characters).`;
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a few minutes, then try again.";
    case "auth/network-request-failed":
      return "You're offline. Connect to the internet and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}

type AuthAction = Mode | "reset" | SocialProvider;

const resetSent = (email: string) =>
  `If there's an account for ${email}, a reset link is on its way. Check your spam folder too.`;

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, signIn, signUp, signInWithProvider, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>("signIn");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState<AuthAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Already signed in? Straight to the app.
  useEffect(() => {
    if (!loading && user) {
      router.replace("/home");
    }
  }, [loading, user, router]);

  // "Forgot password?" (P5-04, D29). The message is the same whether or not
  // the account exists, so the form can't be used to find out who has one.
  const handleReset = async () => {
    const trimmedEmail = email.trim();
    setNotice(null);
    if (!emailRegex.test(trimmedEmail)) {
      setError("Enter your email address above, then tap Forgot password.");
      return;
    }
    setError(null);
    setSubmitting("reset");
    try {
      await resetPassword(trimmedEmail);
      setNotice(resetSent(trimmedEmail));
    } catch (err) {
      const code = typeof err === "object" && err !== null && "code" in err ? (err as { code?: string }).code : undefined;
      if (code === "auth/user-not-found") {
        setNotice(resetSent(trimmedEmail));
      } else {
        setError(mapFirebaseError(code));
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleSocial = async (provider: SocialProvider) => {
    setError(null);
    setNotice(null);
    setSubmitting(provider);
    try {
      await signInWithProvider(provider);
      router.replace("/home");
    } catch (err) {
      if (!isCancelled(err)) {
        console.error(`Signing in with ${provider} failed`, err);
        setError(socialErrorMessage(err, provider));
      }
      setSubmitting(null);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleAuth = async (action: Mode) => {
    const trimmedEmail = email.trim();
    setNotice(null);

    if (!trimmedEmail || !password) {
      setError("Enter both email and password to continue.");
      return;
    }
    if (!emailRegex.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (action === "signUp" && password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters for your password.`);
      return;
    }

    setError(null);
    setSubmitting(action);

    try {
      if (action === "signIn") {
        await signIn(trimmedEmail, password);
      } else {
        await signUp(trimmedEmail, password);
      }
      router.replace("/home");
    } catch (err) {
      const message =
        typeof err === "object" && err !== null && "code" in err
          ? mapFirebaseError((err as { code?: string }).code)
          : "Something went wrong. Please try again.";
      setError(message);
      setSubmitting(null);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    handleAuth(mode);
  };

  return (
    <main className="w-screen flex-1 overflow-x-hidden bg-background lg:grid lg:grid-cols-[1fr_0.95fr]">
      <section className="flex w-screen min-w-0 items-center justify-center px-4 pt-[calc(--spacing(10)+env(safe-area-inset-top))] pb-10 lg:w-auto">
      <Card
        className="rounded-card border"
        style={{ width: "calc(100vw - 2rem)", maxWidth: "22rem" }}
      >
        <CardHeader className="items-center text-center">
          <PowrFitLogo className="mx-auto mb-2 h-9" />
          <CardTitle className="text-title2 text-foreground">
            <h1>{mode === "signIn" ? "Welcome back" : "Create your account"}</h1>
          </CardTitle>
          <CardDescription>
            Log your sets, see your progress and find cheap gyms near you.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {PROVIDERS.length > 0 && (
            <>
              <SocialButtons
                providers={PROVIDERS}
                busy={submitting === "google" || submitting === "apple" ? submitting : null}
                disabled={submitting !== null}
                onSelect={handleSocial}
              />
              <div className="my-5 flex items-center gap-3 text-caption text-muted-foreground" aria-hidden>
                <span className="h-px flex-1 bg-border" />
                or use your email
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}
          <SegmentedControl segments={MODES} value={mode} onChange={switchMode} ariaLabel="Sign in or create an account" />
          <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                autoComplete={mode === "signIn" ? "username" : "email"}
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting !== null}
                aria-invalid={Boolean(error)}
                className="min-h-11"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  // new-password lets iPhone suggest a strong one and save it.
                  autoComplete={mode === "signIn" ? "current-password" : "new-password"}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting !== null}
                  aria-invalid={Boolean(error)}
                  aria-describedby={mode === "signUp" ? "password-hint" : undefined}
                  className="min-h-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center rounded-input text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                </button>
              </div>
              {mode === "signUp" && (
                <p id="password-hint" className="text-caption text-muted-foreground">
                  At least {MIN_PASSWORD} characters.
                </p>
              )}
            </div>

            {mode === "signIn" && (
              <button
                type="button"
                onClick={handleReset}
                disabled={submitting !== null}
                className="-mt-2 flex min-h-11 items-center gap-2 self-end text-footnote font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                {submitting === "reset" && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
                Forgot password?
              </button>
            )}

            {error && (
              <p role="alert" className="text-destructive text-footnote">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="text-footnote text-success">
                {notice}
              </p>
            )}

            <Button type="submit" className="mt-1" disabled={submitting !== null} loading={submitting === mode}>
              {mode === "signIn" ? "Sign in" : "Create account"}
            </Button>
          </form>
          <p className="text-muted-foreground mx-auto mt-6 max-w-xs text-center text-caption">
            Creating an account will sync your workouts and progress securely
            with PowrFit.{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
              Privacy
            </Link>
            {" · "}
            <Link href="/support" className="underline underline-offset-2 hover:text-foreground">
              Support
            </Link>
          </p>
        </CardContent>
      </Card>
      </section>
      <section className="relative hidden overflow-hidden bg-background lg:block">
        <Image
          src="https://images.unsplash.com/photo-1549060279-7e168fcee0c2?q=80&w=1400&auto=format&fit=crop"
          alt="Gym floor with strength training equipment"
          fill
          sizes="50vw"
          className="object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-linear-to-b from-background/5 to-background/90" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-foreground">
          <PowrFitLogo className="mb-6 h-8" />
          <p className="max-w-md text-display font-black uppercase leading-none tracking-normal">
            Every rep, session, and goal in one focused training app.
          </p>
        </div>
      </section>
    </main>
  );
}
