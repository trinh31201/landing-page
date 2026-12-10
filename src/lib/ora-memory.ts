import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ConversationRow } from "./ora-memory.server";

export type { ConversationRow, TranscriptLine } from "./ora-memory.server";

/** Dynamic variables Ora's prompt and first message read. Every key is always sent. */
export type OraVariables = {
  user_name: string;
  user_profile: string;
  ora_analysis: string;
  last_conversation_summary: string;
  returning_user: "yes" | "no";
  memory_enabled: "yes" | "no";
  greeting: string;
};

const FIRST_GREETING = "Hi, I'm Ora. Tell me what you've noticed about your acne.";

export const NEW_VISITOR_VARIABLES: OraVariables = {
  user_name: "unknown",
  user_profile: "None yet.",
  ora_analysis: "None yet.",
  last_conversation_summary: "None yet.",
  returning_user: "no",
  memory_enabled: "no",
  greeting: FIRST_GREETING,
};

export type OraMemory = { conversations: ConversationRow[]; variables: OraVariables };

export const tokenInput = z.object({ token: z.string().min(1) });
export const conversationInput = tokenInput.extend({
  conversationId: z.string().min(1).max(200),
  mode: z.enum(["chat", "call"]),
});
export const saveMemoryInput = conversationInput.extend({
  user_profile: z.string().trim().min(1).max(12000),
  analysis: z.string().trim().min(1).max(12000),
});

export const startInput = tokenInput.extend({ mode: z.enum(["chat", "call"]) });

/** Free plan: a token to start talking, if there's time left this week. */
export async function startConversationFor(data: z.infer<typeof startInput>) {
  const { startConversation } = await import("./ora-usage.server");
  return startConversation(data.token, data.mode);
}

/** For the website: start a conversation if there's free time left this week. */
export const startConversation = createServerFn({ method: "POST" })
  .inputValidator(startInput)
  .handler(({ data }) => startConversationFor(data));

/** Free plan: this week's usage. */
export async function usageFor(data: z.infer<typeof tokenInput>) {
  const { usage } = await import("./ora-usage.server");
  return usage(data.token);
}

export const intakeInput = tokenInput.extend({
  answers: z.string().trim().min(1).max(8000),
});

/** Ora's short "Here's what I heard" points for a new person's welcome answers. */
export async function summarizeIntakeFor(data: z.infer<typeof intakeInput>) {
  const { userClient } = await import("./ora-memory.server");
  await userClient(data.token);
  const { summarizeIntake } = await import("./ora-intake.server");
  return { points: await summarizeIntake(data.answers) };
}

export const commentInput = tokenInput.extend({
  question: z.string().trim().min(1).max(500),
  answer: z.string().trim().min(1).max(4000),
});

/** Ora's one-sentence reaction to a welcome answer, with its voice, shown before the next question. */
export async function commentOnAnswerFor(data: z.infer<typeof commentInput>) {
  const { userClient } = await import("./ora-memory.server");
  await userClient(data.token);
  const { commentOnAnswer, speakIntake } = await import("./ora-intake.server");
  const comment = await commentOnAnswer(data.question, data.answer);
  // Ora's voice for the reaction, in the same request. Without it, the app shows the text only.
  const audio = await speakIntake(comment).catch(() => null);
  return { comment, audio };
}

/** Ora's first clue for a new person, from their welcome answers and the summary they confirmed. */
export async function firstClueFor(data: z.infer<typeof intakeInput>) {
  const { userClient } = await import("./ora-memory.server");
  await userClient(data.token);
  const { firstClue } = await import("./ora-intake.server");
  return { clue: await firstClue(data.answers) };
}

export const transcribeInput = tokenInput.extend({
  // Under Vercel's 4.5 MB request limit: about 3 minutes of speech at the app's quality.
  audio: z.string().min(1).max(4_000_000),
  type: z.string().regex(/^audio\/[\w.+-]+$/),
});

/** What the person said in a short recording, as text. */
export async function transcribeIntakeFor(data: z.infer<typeof transcribeInput>) {
  const { userClient } = await import("./ora-memory.server");
  await userClient(data.token);
  const { transcribeIntake } = await import("./ora-intake.server");
  return { text: await transcribeIntake(data.audio, data.type) };
}

/** Link a conversation that just started to the signed-in user. */
export async function recordConversationFor(data: z.infer<typeof conversationInput>) {
  const { userClient, ensureConversation } = await import("./ora-memory.server");
  const { supabase, userId } = await userClient(data.token);
  await ensureConversation(supabase, userId, data.conversationId, data.mode);
  return { ok: true };
}

/** Save the merged profile and analysis Ora wrote during the conversation (its update_memory tool). */
export async function saveMemoryFromOraFor(data: z.infer<typeof saveMemoryInput>) {
  const { userClient, ensureConversation, saveMemory } = await import("./ora-memory.server");
  const { supabase, userId } = await userClient(data.token);
  await ensureConversation(supabase, userId, data.conversationId, data.mode);
  await saveMemory(
    supabase,
    userId,
    { user_profile: data.user_profile, analysis: data.analysis },
    "ora_tool",
  );
  // Ora already folded this conversation in, so the server's merge skips it.
  await supabase
    .from("ora_conversations")
    .update({ memory_merged: true })
    .eq("conversation_id", data.conversationId);
  return { ok: true };
}

export const recordConversation = createServerFn({ method: "POST" })
  .inputValidator(conversationInput)
  .handler(({ data }) => recordConversationFor(data));

export const saveMemoryFromOra = createServerFn({ method: "POST" })
  .inputValidator(saveMemoryInput)
  .handler(({ data }) => saveMemoryFromOraFor(data));

/**
 * The user's saved conversations and Ora's memory of them. Conversations that finished since the
 * last visit are filled in from ElevenLabs, and any Ora didn't save itself are merged into memory here.
 */
export const loadMemory = createServerFn({ method: "POST" })
  .inputValidator(tokenInput)
  .handler(({ data }) => loadMemoryFor(data));

export async function loadMemoryFor(data: z.infer<typeof tokenInput>): Promise<OraMemory> {
  const server = await import("./ora-memory.server");
  const { supabase, userId, userName } = await server.userClient(data.token);

  const conversations = await server.listConversations(supabase);
  await server.syncPending(supabase, conversations);
  const memory = await server.mergeUnmerged(supabase, userId, conversations);

  // A conversation with no messages isn't worth showing.
  const kept = conversations.filter(
    (row) => !server.isFinal(row.status) || row.transcript.length > 0,
  );
  const summary = kept.map((row) => row.summary).find((value): value is string => Boolean(value));
  const returning = Boolean(memory.user_profile || memory.analysis || summary);

  return {
    conversations: kept,
    variables: {
      user_name: userName ?? NEW_VISITOR_VARIABLES.user_name,
      user_profile: memory.user_profile ?? NEW_VISITOR_VARIABLES.user_profile,
      ora_analysis: memory.analysis ?? NEW_VISITOR_VARIABLES.ora_analysis,
      last_conversation_summary: summary ?? NEW_VISITOR_VARIABLES.last_conversation_summary,
      returning_user: returning ? "yes" : "no",
      memory_enabled: "yes",
      greeting: returning
        ? `Hi${userName ? ` ${userName}` : ""}, welcome back. What's changed with your skin since we last talked?`
        : userName
          ? `Hi ${userName}, I'm Ora. Tell me what you've noticed about your acne.`
          : FIRST_GREETING,
    },
  };
}
