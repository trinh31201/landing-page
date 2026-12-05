import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LOGIN_NEXT_KEY } from "@/components/login-button";
import { getSupabase } from "@/lib/supabase";

/**
 * Where Supabase sends people after Google or an email link. The Supabase client finishes the
 * sign-in from the URL (`?code=…`), then we go back to the page they started on.
 */
export const Route = createFileRoute("/auth/callback")({
  head: () => ({ meta: [{ title: "Signing you in – Ora" }, { name: "robots", content: "noindex" }] }),
  component: AuthCallback,
});

/** Only same-site paths, so the link can't send people to another site. */
function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

function AuthCallback() {
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = safeNext(window.localStorage.getItem(LOGIN_NEXT_KEY));
    window.localStorage.removeItem(LOGIN_NEXT_KEY);
    const providerError = params.get("error_description") || params.get("error");
    if (providerError) {
      setFailed(providerError);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setFailed("Login isn't set up yet.");
      return;
    }
    // getSession waits for the client to finish exchanging the code in the URL.
    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data.session) setFailed(error?.message ?? "The sign-in link didn't work. It may have expired.");
      else window.location.replace(next);
    });
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-white px-6 text-center text-ink">
      {failed ? (
        <>
          <h1 className="font-display text-2xl font-semibold">We couldn’t sign you in</h1>
          <p className="max-w-md text-muted">{failed}</p>
          <a href="/" className="btn-action inline-flex h-12 items-center rounded-xl px-6 font-medium">
            Back to Ora
          </a>
        </>
      ) : (
        <p className="text-lg text-muted" role="status">
          Signing you in…
        </p>
      )}
    </main>
  );
}
