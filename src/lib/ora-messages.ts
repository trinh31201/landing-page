import type { Attachment } from "@/lib/ora-files";
import { getSupabase } from "@/lib/supabase";

export type ChatMessage = {
  id: string;
  from: "ora" | "user";
  text: string;
  /** ISO time the message was sent or received. */
  at: string;
  /** A photo or file sent with the message; its text may then be empty. */
  attachment?: Attachment | null;
};

export const PAGE_SIZE = 100;

type Row = {
  id: string;
  role: "ora" | "user";
  text: string;
  created_at: string;
  attachment: Attachment | null;
};

const toMessage = (row: Row): ChatMessage => ({
  id: row.id,
  from: row.role,
  text: row.text,
  at: row.created_at,
  attachment: row.attachment,
});

/** The newest page of the signed-in user's messages (or the page before `before`), oldest first. */
export async function loadMessages(
  before?: string,
): Promise<{ messages: ChatMessage[]; hasMore: boolean }> {
  const supabase = getSupabase();
  if (!supabase) return { messages: [], hasMore: false };
  let query = supabase
    .from("ora_messages")
    .select("id, role, text, created_at, attachment")
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE + 1);
  if (before) query = query.lt("created_at", before);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];
  return {
    messages: rows.slice(0, PAGE_SIZE).reverse().map(toMessage),
    hasMore: rows.length > PAGE_SIZE,
  };
}

/** Save one message as soon as it's sent or received. RLS ties it to the signed-in user. */
export async function saveMessage(
  message: ChatMessage,
  conversationId: string | null,
  via: "chat" | "call",
) {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase.from("ora_messages").insert({
    id: message.id,
    role: message.from,
    text: message.text,
    conversation_id: conversationId,
    via,
    created_at: message.at,
    ...(message.attachment ? { attachment: message.attachment } : {}),
  });
  if (error) throw new Error(error.message);
}
