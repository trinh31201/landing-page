import { useEffect, useRef, useState, type ReactNode } from "react";
import { localPath, useLang } from "@/lib/i18n";
import { createPortal } from "react-dom";
import { LogOut, Trash2, X } from "lucide-react";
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

/** Every word in the sign-in dialog and account menu, in English and Japanese. */
const COPY = {
  en: {
    signInFailed: "Google sign-in didn’t start. Please try again.",
    logIn: "Log in",
    title: "Log in for a more personalized experience",
    body: "Includes long-term memory, access to new features, and longer sessions.",
    google: "Continue with Google",
    agree: ["By continuing, you agree to Ora’s ", "Terms", " and ", "Privacy Policy", "."],
    close: "Close",
    deleteFailed: "We couldn’t delete your account. Please try again.",
    account: "Account",
    accountOf: (name: string) => `Account: ${name}`,
    deleteWarning:
      "This permanently deletes your conversations and everything Ora remembers about you. It can’t be undone.",
    cancel: "Cancel",
    deleting: "Deleting…",
    delete: "Delete",
    logOut: "Log out",
    deleteAccount: "Delete account",
  },
  ja: {
    signInFailed: "Googleでのログインを開始できませんでした。もう一度お試しください。",
    logIn: "ログイン",
    title: "ログインすると、あなたに合わせた体験ができます",
    body: "長期の記憶、新機能、より長い会話が使えるようになります。",
    google: "Googleで続ける",
    agree: ["続けることで、Oraの", "利用規約", "と", "プライバシーポリシー", "に同意したものとみなされます。"],
    close: "閉じる",
    deleteFailed: "アカウントを削除できませんでした。もう一度お試しください。",
    account: "アカウント",
    accountOf: (name: string) => `アカウント：${name}`,
    deleteWarning: "あなたの会話と、Oraが覚えているすべての情報が完全に削除されます。元に戻すことはできません。",
    cancel: "キャンセル",
    deleting: "削除しています…",
    delete: "削除する",
    logOut: "ログアウト",
    deleteAccount: "アカウントを削除",
  },
};

const secondaryClass =
  "inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-line text-sm font-medium text-ink hover:bg-ink/5";

/** Centered login dialog: Continue with Google. The first login creates the account. */
function LoginDialog({ onClose }: { onClose: () => void }) {
  const lang = useLang();
  const t = COPY[lang];
  const supabase = getSupabase()!;
  const [error, setError] = useState<string | null>(null);

  async function google() {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href.split("#")[0] },
    });
    if (error) setError(t.signInFailed);
  }

  return (
    <Modal label={t.logIn} closeLabel={t.close} onClose={onClose}>
      <img
        src="/ora-logo.png"
        alt=""
        width={48}
        height={48}
        className="mx-auto size-12 object-contain"
      />
      <h2 className="mt-4 text-center font-display text-2xl font-semibold">
        {t.title}
      </h2>
      <p className="mt-2 text-center text-sm text-muted">
        {t.body}
      </p>
      <button type="button" onClick={google} className={`${secondaryClass} mt-6`}>
        <GoogleIcon />
        {t.google}
      </button>
      {error ? (
        <p role="alert" className="mt-4 text-center text-sm font-medium">
          {error}
        </p>
      ) : null}
      <p className="mt-6 text-center text-xs leading-relaxed text-muted">
        {t.agree[0]}
        <a href={localPath(lang, "/terms")} className="underline underline-offset-4">
          {t.agree[1]}
        </a>
        {t.agree[2]}
        <a href={localPath(lang, "/privacy")} className="underline underline-offset-4">
          {t.agree[3]}
        </a>
        {t.agree[4]}
      </p>
    </Modal>
  );
}

/** A centered dialog over a dimmed page. Escape or a click outside closes it. */
function Modal({
  label,
  closeLabel = "Close",
  onClose,
  children,
}: {
  label: string;
  closeLabel?: string;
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
          aria-label={closeLabel}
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
  const t = COPY[useLang()];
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
      setError(t.deleteFailed);
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    onClose();
  }

  return (
    <div
      role="menu"
      aria-label={t.account}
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
            {t.deleteWarning}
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
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={deleteAccount}
              disabled={busy}
              className="h-10 flex-1 rounded-xl bg-[#C2413C] text-sm font-medium text-white hover:bg-[#a9372f] disabled:opacity-60"
            >
              {busy ? t.deleting : t.delete}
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
            {t.logOut}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => setConfirming(true)}
            className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-[#C2413C] hover:bg-ink/5"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {t.deleteAccount}
          </button>
        </>
      )}
    </div>
  );
}

/** "Log in" in the top right, or the signed-in user's picture. Optional: nothing on the site needs it. */
export function LoginButton() {
  const t = COPY[useLang()];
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
          aria-label={t.accountOf(userName(user))}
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
        {t.logIn}
      </button>
      {open ? <LoginDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}
