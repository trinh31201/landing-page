import { useEffect, useRef, useState, type FormEvent } from "react";
import { LogOut, Mail, X } from "lucide-react";
import { APP_URL, browserHostKind } from "@/lib/app-host";
import { getSupabase, useSupabaseSession } from "@/lib/supabase";

/** Remembered across the sign-in round trip; /auth/callback returns here afterwards. */
export const LOGIN_NEXT_KEY = "ora-login-next";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}

/** "Log in" in the top right. Optional: nothing on the site needs it. Hidden when Supabase isn't configured. */
export function LoginButton() {
  const { ready, session } = useSupabaseSession();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    // The landing page's "Log in" links here with ?login=1: open the panel straight away.
    const url = new URL(window.location.href);
    if (url.searchParams.get("login") === "1") {
      setOpen(true);
      url.searchParams.delete("login");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDown(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Logging in happens on the app; the landing page just links there.
  if (mounted && browserHostKind() === "landing") {
    return (
      <a
        href={`${APP_URL}/?login=1`}
        className="inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-medium text-ink hover:bg-ink/5"
      >
        Log in
      </a>
    );
  }

  const supabase = mounted ? getSupabase() : null;
  if (!supabase || !ready) return null;

  // Supabase only redirects to allow-listed URLs, so always come back through /auth/callback.
  const redirectTo = `${window.location.origin}/auth/callback`;
  function rememberPage() {
    window.localStorage.setItem(LOGIN_NEXT_KEY, window.location.pathname + window.location.search);
  }

  async function google() {
    rememberPage();
    await supabase!.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  }

  async function sendLink(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || state === "sending") return;
    setState("sending");
    rememberPage();
    const { error } = await supabase!.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });
    setState(error ? "error" : "sent");
  }

  const user = session?.user;
  const label = user ? (user.user_metadata?.full_name as string | undefined) || user.email || "Account" : null;

  return (
    <div ref={panelRef} className="relative">
      {user ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={`Account: ${label}`}
          className="flex size-11 items-center justify-center rounded-full bg-ink font-semibold text-bg"
        >
          {(label ?? "?").charAt(0).toUpperCase()}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-medium text-ink hover:bg-ink/5"
        >
          Log in
        </button>
      )}

      {open ? (
        <div
          role="dialog"
          aria-label={user ? "Account" : "Log in"}
          className="absolute right-0 top-13 z-50 w-[min(20rem,calc(100vw-2.5rem))] rounded-2xl border border-line bg-bg p-5 text-ink shadow-[0_12px_32px_rgba(38,48,43,0.14)]"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full text-muted hover:bg-ink/5"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
          {user ? (
            <>
              <p className="pr-8 text-sm text-muted">Signed in as</p>
              <p className="truncate pr-8 font-medium">{user.email}</p>
              <p className="mt-3 text-sm text-muted">Ora saves your conversations so it can remember you next time.</p>
              <button
                type="button"
                onClick={async () => {
                  await supabase.auth.signOut();
                  setOpen(false);
                }}
                className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line text-sm font-medium hover:bg-ink/5"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Log out
              </button>
            </>
          ) : (
            <>
              <h2 className="pr-8 font-display text-lg font-semibold">Log in to Ora</h2>
              <p className="mt-1 text-sm text-muted">Optional. Ora will remember your conversations.</p>
              <button
                type="button"
                onClick={google}
                className="mt-4 inline-flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-line text-sm font-medium hover:bg-ink/5"
              >
                <GoogleIcon />
                Continue with Google
              </button>
              <div className="my-4 flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
              </div>
              {state === "sent" ? (
                <p role="status" className="text-sm">
                  Check <span className="font-medium">{email}</span> for a sign-in link.
                </p>
              ) : (
                <form onSubmit={sendLink}>
                  <label htmlFor="login-email" className="sr-only">
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="block h-11 w-full rounded-xl border border-line px-4 text-sm outline-none focus:border-ink"
                  />
                  <button
                    type="submit"
                    disabled={state === "sending"}
                    className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink text-sm font-medium text-bg disabled:bg-[#B5BBB8]"
                  >
                    <Mail className="size-4" aria-hidden="true" />
                    {state === "sending" ? "Sending…" : "Email me a sign-in link"}
                  </button>
                  {state === "error" ? (
                    <p role="alert" className="mt-2 text-sm">
                      That didn’t send. Please try again.
                    </p>
                  ) : null}
                </form>
              )}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
