import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mergeMemory, type Memory } from "./ora-merge.server";

// A dev copy of the agent can be used locally via VITE_ORA_AGENT_ID.
export const ORA_AGENT_ID =
  process.env.VITE_ORA_AGENT_ID?.trim() || "agent_0801m8jr36r3eywrvkmy8grnsg6a";
const ELEVENLABS_API = "https://api.elevenlabs.io/v1/convai/conversations";

export type TranscriptLine = { from: "ora" | "user"; text: string };

export type ConversationRow = {
  conversation_id: string;
  mode: "chat" | "call";
  status: string;
  title: string | null;
  summary: string | null;
  user_profile: string | null;
  analysis: string | null;
  what_user_learned: string | null;
  transcript: TranscriptLine[];
  duration_secs: number | null;
  memory_merged: boolean;
  started_at: string;
};

function serverEnv(key: string): string {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`${key} is not set on the server.`);
  return value;
}

/** A Supabase client acting as the signed-in user (RLS applies), plus their verified id. */
export async function userClient(
  token: string,
): Promise<{ supabase: SupabaseClient; userId: string; userName: string | null; email: string | null }> {
  const supabase = createClient(
    process.env.SUPABASE_URL?.trim() || serverEnv("VITE_SUPABASE_URL"),
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || serverEnv("VITE_SUPABASE_PUBLISHABLE_KEY"),
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    },
  );
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) throw new Error("Not signed in.");
  const meta = data.user.user_metadata ?? {};
  const fullName = (meta.full_name as string | undefined) || (meta.name as string | undefined);
  // Only a confirmed email counts (Google sign-ins always are), so no one can claim someone else's.
  const email = data.user.email && data.user.email_confirmed_at ? data.user.email.toLowerCase() : null;
  return { supabase, userId: data.user.id, userName: fullName?.split(" ")[0] || null, email };
}

type ElevenLabsConversation = {
  agent_id?: string;
  status?: string;
  transcript?: { role?: string; message?: string | null }[];
  metadata?: { call_duration_secs?: number; start_time_unix_secs?: number };
  analysis?: {
    transcript_summary?: string | null;
    call_summary_title?: string | null;
    data_collection_results?: Record<string, { name?: string; value?: unknown } | undefined>;
  } | null;
};

/** ElevenLabs answered with an error; `status` 404 means there's no such conversation. */
export class ElevenLabsError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function fetchConversation(conversationId: string): Promise<ElevenLabsConversation> {
  const response = await fetch(`${ELEVENLABS_API}/${encodeURIComponent(conversationId)}`, {
    headers: { "xi-api-key": serverEnv("ELEVENLABS_API_KEY") },
  });
  if (!response.ok)
    throw new ElevenLabsError(`ElevenLabs returned ${response.status} for the conversation.`, response.status);
  return (await response.json()) as ElevenLabsConversation;
}

function text(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s ? s : null;
}

/** Map an ElevenLabs conversation onto the columns we store. */
export function toRowFields(conversation: ElevenLabsConversation) {
  // Results are keyed by the data collection item's id (e.g. "aitem_…"); find each by its name.
  const results = Object.values(conversation.analysis?.data_collection_results ?? {});
  const field = (name: string) =>
    text(
      (
        results.find((item) => item?.name === name) ??
        conversation.analysis?.data_collection_results?.[name]
      )?.value,
    );
  const transcript: TranscriptLine[] = (conversation.transcript ?? [])
    .map((line) => ({
      from: line.role === "user" ? ("user" as const) : ("ora" as const),
      text: text(line.message) ?? "",
    }))
    .filter((line) => line.text);
  const startUnix = conversation.metadata?.start_time_unix_secs;
  return {
    status: conversation.status ?? "pending",
    title: text(conversation.analysis?.call_summary_title),
    summary: text(conversation.analysis?.transcript_summary),
    user_profile: field("user_profile"),
    analysis: field("analysis"),
    what_user_learned: field("what_user_learned"),
    transcript,
    duration_secs: conversation.metadata?.call_duration_secs ?? null,
    ...(startUnix ? { started_at: new Date(startUnix * 1000).toISOString() } : {}),
    updated_at: new Date().toISOString(),
  };
}

/** Statuses after which ElevenLabs won't change the conversation again. */
export function isFinal(status: string) {
  return status === "done" || status === "failed";
}

const CONVERSATION_COLUMNS =
  "conversation_id, mode, status, title, summary, user_profile, analysis, what_user_learned, transcript, duration_secs, memory_merged, started_at";

/** Save a conversation row for this user, once it's confirmed to be one of Ora's conversations. */
export async function ensureConversation(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
  mode: "chat" | "call",
) {
  const { data: existing } = await supabase
    .from("ora_conversations")
    .select("conversation_id")
    .eq("conversation_id", conversationId)
    .maybeSingle();
  if (existing) return;
  const conversation = await fetchConversation(conversationId);
  if (conversation.agent_id !== ORA_AGENT_ID) throw new Error("Not an Ora conversation.");
  const { error } = await supabase
    .from("ora_conversations")
    .upsert(
      { conversation_id: conversationId, user_id: userId, mode, status: "pending" },
      { onConflict: "conversation_id", ignoreDuplicates: true },
    );
  if (error) throw new Error(error.message);
}

/** The user's latest conversations, newest first. */
export async function listConversations(supabase: SupabaseClient): Promise<ConversationRow[]> {
  const { data, error } = await supabase
    .from("ora_conversations")
    .select(CONVERSATION_COLUMNS)
    .order("started_at", { ascending: false })
    .limit(30);
  if (error) throw new Error(error.message);
  return ((data ?? []) as ConversationRow[]).map((row) => ({
    ...row,
    transcript: normalizeTranscript(row.transcript),
  }));
}

/** Accepts both our { from, text } lines and ElevenLabs-style { role, message } lines from older rows. */
function normalizeTranscript(value: unknown): TranscriptLine[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((line: { from?: string; role?: string; text?: unknown; message?: unknown }) => ({
      from: (line?.from ?? line?.role) === "user" ? ("user" as const) : ("ora" as const),
      text: text(line?.text ?? line?.message) ?? "",
    }))
    .filter((line) => line.text);
}

/** Fill in conversations whose transcript and analysis weren't ready yet. Updates `rows` in place. */
export async function syncPending(supabase: SupabaseClient, rows: ConversationRow[]) {
  const pending = rows.filter((row) => !isFinal(row.status)).slice(0, 5);
  await Promise.all(
    pending.map(async (row) => {
      try {
        const fields = toRowFields(await fetchConversation(row.conversation_id));
        const { error } = await supabase
          .from("ora_conversations")
          .update(fields)
          .eq("conversation_id", row.conversation_id);
        if (!error) Object.assign(row, fields);
      } catch {
        // Try again next time.
      }
    }),
  );
  rows.sort((a, b) => b.started_at.localeCompare(a.started_at));
}

export async function getMemory(supabase: SupabaseClient): Promise<Memory> {
  const { data } = await supabase.from("ora_memory").select("user_profile, analysis").maybeSingle();
  return { user_profile: data?.user_profile ?? null, analysis: data?.analysis ?? null };
}

export async function saveMemory(
  supabase: SupabaseClient,
  userId: string,
  memory: Memory,
  source: "ora_tool" | "server_merge",
) {
  const { error } = await supabase
    .from("ora_memory")
    .upsert({ user_id: userId, ...memory, source, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

/**
 * The backup path: merge each finished conversation that Ora didn't save with its
 * update_memory tool into the user's memory, oldest first. Returns the current memory.
 */
export async function mergeUnmerged(
  supabase: SupabaseClient,
  userId: string,
  rows: ConversationRow[],
): Promise<Memory> {
  let memory = await getMemory(supabase);
  const todo = rows.filter((row) => isFinal(row.status) && !row.memory_merged).reverse();
  for (const row of todo) {
    // Claim the row first, so two page loads never merge the same conversation twice.
    const { data: claimed } = await supabase
      .from("ora_conversations")
      .update({ memory_merged: true })
      .eq("conversation_id", row.conversation_id)
      .eq("memory_merged", false)
      .select("conversation_id");
    if (!claimed?.length) continue;
    row.memory_merged = true;
    if (row.transcript.length === 0 || (!row.user_profile && !row.analysis)) continue;
    try {
      memory = await mergeMemory(memory, {
        user_profile: row.user_profile,
        analysis: row.analysis,
        summary: row.summary,
      });
      await saveMemory(supabase, userId, memory, "server_merge");
    } catch {
      // Let the next visit try again.
      row.memory_merged = false;
      await supabase
        .from("ora_conversations")
        .update({ memory_merged: false })
        .eq("conversation_id", row.conversation_id);
      break;
    }
  }
  return memory;
}
