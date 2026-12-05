import { useEffect, useState } from "react";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

let client: SupabaseClient | null = null;

/** The browser Supabase client, or null when Supabase isn't configured (login is then hidden). */
export function getSupabase(): SupabaseClient | null {
  if (typeof window === "undefined" || !URL || !KEY) return null;
  client ??= createClient(URL, KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
  });
  return client;
}

export type SessionState = { ready: boolean; session: Session | null };

/** The current Supabase session. `ready` is false until the stored session has been read. */
export function useSupabaseSession(): SessionState {
  const [state, setState] = useState<SessionState>({ ready: false, session: null });
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setState({ ready: true, session: null });
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setState({ ready: true, session: data.session });
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setState({ ready: true, session });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return state;
}
