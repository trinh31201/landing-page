import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, LogOut, Trash2, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, useSupabaseSession } from "@/lib/supabase";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

function userName(user: User) {
  const meta = user.user_metadata ?? {};
  return (
    (meta.full_name as string | undefined) ||
    (meta.name as string | undefined) ||
    user.email ||
    "Account"
  );
}

function Avatar({ user, size }: { user: User; size: string }) {
  const meta = user.user_metadata ?? {};
  const picture = (meta.avatar_url as string | undefined) || (meta.picture as string | undefined);
  const [broken, setBroken] = useState(false);
  if (picture && !broken) {
    return (
      <img
        src={picture}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={`${size} rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      className={`${size} flex items-center justify-center rounded-full bg-ink font-semibold text-bg`}
    >
      {userName(user).charAt(0).toUpperCase()}
    </span>
  );
}

const fieldClass =
  "block h-12 w-full rounded-xl border border-line px-4 text-base outline-none focus:border-ink";
const primaryClass =
  "inline-flex h-12 w-full items-center justify-center rounded-xl bg-ink text-sm font-medium text-bg disabled:bg-[#B5BBB8]";
const secondaryClass =
  "inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-line text-sm font-medium text-ink hover:bg-ink/5";

/** Centered login dialog: Google, or a 6-digit code sent by email. One flow for log in and sign up. */
function LoginDialog({ onClose }: { onClose: () => void }) {
  const supabase = getSupabase()!;
  const [step, setStep] = useState<"start" | "code">("start");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  async function google() {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href.split("#")[0] },
    });
    if (error) setError("Google sign-in didn’t start. Please try again.");
  }

  async function sendCode(event?: FormEvent) {
    event?.preventDefault();
    const address = email.trim();
    if (!address || busy) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    if (error) {
      setError(
        error.status === 429
          ? "Too many tries. Please wait a minute, then try again."
          : "We couldn’t send the code. Check the email address and try again.",
      );
      return;
    }
    if (step === "code") setResent(true);
    setStep("code");
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    const token = code.replace(/\D/g, "");
    if (token.length < 6 || busy) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: "email" });
    setBusy(false);
    if (error) {
      setError("That code didn’t work. Check it, or send a new one.");
      return;
    }
    onClose();
  }

  return (
    <Modal label="Log in to Ora" onClose={onClose}>
      <img
        src="/ora-logo.png"
        alt=""
        width={48}
        height={48}
        className="mx-auto size-12 object-contain"
      />
      {step === "start" ? (
        <>
          <h2 className="mt-4 text-center font-display text-2xl font-semibold">
            Log in for a more personalized experience
          </h2>
          <p className="mt-2 text-center text-sm text-muted">
            Includes long-term memory, saved conversations on any device, and early access to new
            features.
          </p>
          <button type="button" onClick={google} className={`${secondaryClass} mt-6`}>
            <GoogleIcon />
            Continue with Google
          </button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" />
            OR
            <span className="h-px flex-1 bg-line" />
          </div>
          <form onSubmit={sendCode}>
            <label htmlFor="login-email" className="sr-only">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              className={fieldClass}
            />
            <button type="submit" disabled={busy} className={`${primaryClass} mt-3`}>
              {busy ? "Sending…" : "Continue with email"}
            </button>
          </form>
        </>
      ) : (
        <>
          <h2 className="mt-4 text-center font-display text-2xl font-semibold">Check your email</h2>
          <p className="mt-2 text-center text-sm text-muted">
            We sent a code to <span className="font-medium text-ink">{email.trim()}</span>
          </p>
          <form onSubmit={verify} className="mt-6">
            <label htmlFor="login-code" className="sr-only">
              Code
            </label>
            <input
              id="login-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={10}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              placeholder="Enter code"
              className={`${fieldClass} text-center tracking-[0.4em]`}
            />
            <button
              type="submit"
              disabled={busy || code.length < 6}
              className={`${primaryClass} mt-3`}
            >
              {busy ? "Checking…" : "Continue"}
            </button>
          </form>
          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep("start");
                setCode("");
                setError(null);
                setResent(false);
              }}
              className="inline-flex items-center gap-1 text-muted hover:text-ink"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Use another email
            </button>
            <button
              type="button"
              onClick={() => sendCode()}
              disabled={busy}
              className="text-muted underline underline-offset-4 hover:text-ink"
            >
              {resent ? "Sent again" : "Resend code"}
            </button>
          </div>
        </>
      )}
      {error ? (
        <p role="alert" className="mt-4 text-center text-sm font-medium">
          {error}
        </p>
      ) : null}
      <p className="mt-6 text-center text-xs leading-relaxed text-muted">
        By continuing, you agree to Ora’s{" "}
        <a href="/terms" className="underline underline-offset-4">
          Terms
        </a>{" "}
        and{" "}
        <a href="/privacy" className="underline underline-offset-4">
          Privacy Policy
        </a>
        .
      </p>
    </Modal>
  );
}

/** A centered dialog over a dimmed page. Escape or a click outside closes it. */
function Modal({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="relative w-full max-w-sm rounded-3xl bg-bg p-8 text-ink shadow-[0_24px_64px_rgba(38,48,43,0.24)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full text-muted hover:bg-ink/5"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** The signed-in menu: who you are, log out, and delete your account. */
function AccountMenu({ user, onClose }: { user: User; onClose: () => void }) {
  const supabase = getSupabase()!;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logOut() {
    await supabase.auth.signOut();
    onClose();
  }

  async function deleteAccount() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setBusy(false);
      setError("We couldn’t delete your account. Please try again.");
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    onClose();
  }

  return (
    <div
      role="menu"
      aria-label="Account"
      className="absolute top-13 right-0 z-50 w-[min(18rem,calc(100vw-2.5rem))] rounded-2xl border border-line bg-bg p-2 text-ink shadow-[0_12px_32px_rgba(38,48,43,0.14)]"
    >
      <div className="flex items-center gap-3 px-3 py-3">
        <Avatar user={user} size="size-10 flex-none" />
        <div className="min-w-0">
          <p className="truncate font-medium">{userName(user)}</p>
          {user.email && userName(user) !== user.email ? (
            <p className="truncate text-sm text-muted">{user.email}</p>
          ) : null}
        </div>
      </div>
      <div className="my-1 h-px bg-line" />
      {confirming ? (
        <div className="px-3 py-3">
          <p className="font-medium">Delete your account?</p>
          <p className="mt-1 text-sm text-muted">
            This permanently deletes your conversations and everything Ora remembers about you. It
            can’t be undone.
          </p>
          {error ? (
            <p role="alert" className="mt-2 text-sm font-medium">
              {error}
            </p>
          ) : null}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={busy}
              className="h-10 flex-1 rounded-xl border border-line text-sm font-medium hover:bg-ink/5"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={deleteAccount}
              disabled={busy}
              className="h-10 flex-1 rounded-xl bg-[#C2413C] text-sm font-medium text-white hover:bg-[#a9372f] disabled:opacity-60"
            >
              {busy ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={logOut}
            className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm hover:bg-ink/5"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => setConfirming(true)}
            className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-[#C2413C] hover:bg-ink/5"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete account
          </button>
        </>
      )}
    </div>
  );
}

/** "Log in" in the top right, or the signed-in user's picture. Optional: nothing on the site needs it. */
export function LoginButton() {
  const { ready, session } = useSupabaseSession();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const user = session?.user ?? null;

  useEffect(() => setMounted(true), []);

  // The account menu closes on a click outside or Escape (the login dialog handles its own).
  useEffect(() => {
    if (!open || !user) return;
    function onDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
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
  }, [open, user]);

  // Close whatever was open when someone logs in or out.
  const userId = user?.id;
  useEffect(() => setOpen(false), [userId]);

  if (!mounted || !getSupabase() || !ready) return null;

  if (user) {
    return (
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={`Account: ${userName(user)}`}
          className="flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Avatar user={user} size="size-10" />
        </button>
        {open ? <AccountMenu user={user} onClose={() => setOpen(false)} /> : null}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-medium text-ink hover:bg-ink/5"
      >
        Log in
      </button>
      {open ? <LoginDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}
