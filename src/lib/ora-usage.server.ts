import { createClient } from "@supabase/supabase-js";
import { ElevenLabsError, fetchConversation, isFinal, ORA_AGENT_ID, userClient } from "./ora-memory.server";

/**
 * Free plan: about 30 minutes with Ora a week. Time is counted in replies (one per thing the person
 * says), not by the clock, so pauses never use it up. A back-and-forth is about 30 seconds.
 */
export const FREE_REPLIES_PER_WEEK = 60;
/** A conversation that never finished cleanly counts as this many replies. */
const UNCOUNTED_REPLIES = 20;
const TOKEN_API = "https://api.elevenlabs.io/v1/convai/conversation/token";

export type Usage = { used: number; limit: number; percent: number; resetsAt: string };

function serverEnv(key: string): string {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`${key} is not set on the server.`);
  return value;
}

/**
 * Writes usage rows. Needs the service role key (set it on Vercel only, never in the app).
 * Without SUPABASE_SERVICE_ROLE_KEY there's no weekly limit: nothing is recorded and everyone can talk.
 */
function admin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) return null;
  return createClient(process.env.SUPABASE_URL?.trim() || serverEnv("VITE_SUPABASE_URL"), key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * Testers with no weekly limit: ORA_UNLIMITED_EMAILS on the server, comma-separated. It lives only
 * in the server's settings, so no one can add themselves. Each conversation still has the agent's cap.
 */
function isUnlimited(email: string | null) {
  if (!email) return false;
  const list = (process.env.ORA_UNLIMITED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email);
}

/** The week starts Monday 00:00 UTC. */
export function weekStart(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  return start;
}

/** Replies in a finished conversation, or null if it's still going and too new to count. */
async function countReplies(conversationId: string, startedAt: string): Promise<number | null> {
  const age = Date.now() - new Date(startedAt).getTime();
  try {
    const conversation = await fetchConversation(conversationId);
    if (!isFinal(conversation.status ?? "")) return age > 2 * 60 * 60 * 1000 ? UNCOUNTED_REPLIES : null;
    return (conversation.transcript ?? []).filter(
      (line) => line.role === "user" && (line.message ?? "").trim(),
    ).length;
  } catch (problem) {
    // Not found: they got a token but never started talking. Any other error (network, rate
    // limit, outage) leaves it uncounted, to try again next time, so it's never saved as 0 by mistake.
    // If it still can't be read after a day, it counts like a typical conversation, never as free.
    if (problem instanceof ElevenLabsError && problem.status === 404) return age > 15 * 60 * 1000 ? 0 : null;
    return age > 24 * 60 * 60 * 1000 ? UNCOUNTED_REPLIES : null;
  }
}

export async function usageForUser(userId: string): Promise<Usage> {
  const db = admin();
  const since = weekStart();
  const resetsAt = new Date(since.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const limit = FREE_REPLIES_PER_WEEK;
  if (!db) return { used: 0, limit, percent: 0, resetsAt };
  const { data, error } = await db
    .from("ora_sessions")
    .select("conversation_id, replies, started_at")
    .eq("user_id", userId)
    .gte("started_at", since.toISOString());
  if (error) {
    // A wrong key or a database problem never stops people talking: count nothing this time.
    console.error("Couldn't read usage", error.message);
    return { used: 0, limit, percent: 0, resetsAt };
  }
  let used = 0;
  for (const row of data ?? []) {
    let replies = row.replies as number | null;
    if (replies === null) {
      replies = await countReplies(row.conversation_id, row.started_at);
      if (replies !== null)
        await db.from("ora_sessions").update({ replies }).eq("conversation_id", row.conversation_id);
    }
    used += replies ?? 0;
  }
  return { used, limit, percent: Math.min(100, Math.round((used / limit) * 100)), resetsAt };
}

/** How much of this week's free time the signed-in person has used. */
export async function usage(token: string) {
  const { userId } = await userClient(token);
  return { usage: await usageForUser(userId) };
}

/**
 * Starts a conversation if there's free time left this week: a one-time token for the agent,
 * recorded against the person. A conversation already going is never cut off.
 */
export async function startConversation(token: string, mode: "chat" | "call") {
  const { userId, email } = await userClient(token);
  const current = await usageForUser(userId);
  if (current.used >= current.limit && !isUnlimited(email)) return { allowed: false as const, usage: current };
  const response = await fetch(`${TOKEN_API}?agent_id=${encodeURIComponent(ORA_AGENT_ID)}`, {
    headers: { "xi-api-key": serverEnv("ELEVENLABS_API_KEY") },
  });
  if (!response.ok) throw new Error(`ElevenLabs returned ${response.status} for a token.`);
  const body = (await response.json()) as { token?: string; conversation_id?: string };
  if (!body.token) throw new Error("ElevenLabs sent no token.");
  const db = admin();
  if (db && body.conversation_id) {
    const { error } = await db
      .from("ora_sessions")
      .insert({ conversation_id: body.conversation_id, user_id: userId, mode });
    if (error) console.error("Couldn't record the conversation", error.message);
  }
  return { allowed: true as const, conversationToken: body.token, usage: current };
}
