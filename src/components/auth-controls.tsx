import { useState } from "react";
import { SignedIn, SignedOut, UserButton } from "@/lib/auth/gates";
import { authEnabled, signIn } from "@/lib/auth/client";

/**
 * Compact header control: "Log in" (Google) when signed out, identity chip when signed in.
 * Pages stay fully usable without signing in — this is opt-in identity only.
 */
export function AuthControls({ className = "" }: { className?: string }) {
  if (!authEnabled) return null;

  return (
    <div className={`flex items-center gap-2 ${className}`.trim()}>
      <SignedOut>
        <LogInButton />
      </SignedOut>
      <SignedIn>
        <UserButton />
      </SignedIn>
    </div>
  );
}

function LogInButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true);
          setError(null);
          void signIn("grok-google", {
            callbackURL:
              typeof window !== "undefined"
                ? window.location.pathname + window.location.search
                : "/",
          })
            .catch((err: unknown) => {
              const message =
                err instanceof Error ? err.message : "Sign-in failed. Please try again.";
              setError(message);
              setPending(false);
            });
        }}
        className="inline-flex h-11 items-center rounded-xl border border-line bg-card px-4 text-sm font-medium text-ink hover:bg-peach-soft disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Signing in…" : "Log in"}
      </button>
      {error ? (
        <p role="alert" className="max-w-[16rem] text-right text-xs text-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
