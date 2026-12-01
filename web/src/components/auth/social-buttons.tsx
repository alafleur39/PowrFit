"use client";

import { Loader2 } from "lucide-react";

import { PROVIDER_NAME, type SocialProvider } from "@/lib/auth/social";
import { cn } from "@/lib/utils";

// "Continue with Apple / Google". Apple's rules: its button is at least as
// big and as high up as any other sign-in button, with the Apple logo and
// white or black fill. Google's: the standard four-color "G" on a neutral
// button. Both are the same size, above the email form.

function AppleLogo() {
  return (
    <svg viewBox="0 0 17 20" className="size-5" aria-hidden fill="currentColor">
      <path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2.1-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1ZM11.6 3c.7-.9 1.2-2 1.1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1.1 3 1.1.1 2.2-.6 2.9-1.4Z" />
    </svg>
  );
}

/** Google's "G" mark. Its four brand colors are part of the logo itself. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.7 6c4.5-4.1 7.1-10.2 7.1-17.4Z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1Z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48Z" />
    </svg>
  );
}

export function SocialButtons({
  providers,
  busy,
  disabled,
  onSelect,
}: {
  providers: SocialProvider[];
  busy: SocialProvider | null;
  disabled: boolean;
  onSelect: (provider: SocialProvider) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {providers.map((provider) => (
        <button
          key={provider}
          type="button"
          onClick={() => onSelect(provider)}
          disabled={disabled}
          aria-busy={busy === provider || undefined}
          className={cn(
            "inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full px-5 text-body font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50",
            provider === "apple"
              ? "bg-foreground text-background hover:bg-foreground/90"
              : "border border-border bg-surface-raised text-foreground hover:bg-foreground/10"
          )}
        >
          {busy === provider ? (
            <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
          ) : provider === "apple" ? (
            <AppleLogo />
          ) : (
            <GoogleLogo />
          )}
          Continue with {PROVIDER_NAME[provider]}
        </button>
      ))}
    </div>
  );
}
