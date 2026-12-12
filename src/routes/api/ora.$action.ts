import { createFileRoute } from "@tanstack/react-router";
import type { z } from "zod";
import {
  commentInput,
  commentOnAnswerFor,
  conversationInput,
  firstClueFor,
  intakeInput,
  loadMemoryFor,
  recordConversationFor,
  saveMemoryFromOraFor,
  saveMemoryInput,
  startConversationFor,
  startInput,
  transcribeInput,
  transcribeIntakeFor,
  summarizeIntakeFor,
  tokenInput,
  usageFor,
} from "@/lib/ora-memory";

/**
 * The same memory functions the Talk page uses, as plain JSON endpoints for the mobile app.
 * Send the Supabase access token as "Authorization: Bearer <token>".
 *   POST /api/ora/memory        → { conversations, variables }
 *   POST /api/ora/record        { conversationId, mode }
 *   POST /api/ora/save-memory   { conversationId, mode, user_profile, analysis }
 *   POST /api/ora/intake-summary { answers } → { points }
 *   POST /api/ora/intake-clue { answers } → { clue: { title, quote, why, others } }
 *   POST /api/ora/intake-transcribe { audio, type } → { text } (audio: base64)
 *   POST /api/ora/intake-comment { question, answer } → { comment, audio } (audio: base64 MP3 in Ora's voice, or null)
 *   POST /api/ora/start         { mode } → { allowed, conversationToken?, usage } (free plan: 30 minutes a week)
 *   POST /api/ora/usage         → { usage: { used, limit, percent, resetsAt } }
 */
const ACTIONS = {
  memory: { input: tokenInput, run: loadMemoryFor },
  record: { input: conversationInput, run: recordConversationFor },
  "save-memory": { input: saveMemoryInput, run: saveMemoryFromOraFor },
  "intake-summary": { input: intakeInput, run: summarizeIntakeFor },
  "intake-comment": { input: commentInput, run: commentOnAnswerFor },
  "intake-clue": { input: intakeInput, run: firstClueFor },
  "intake-transcribe": { input: transcribeInput, run: transcribeIntakeFor },
  start: { input: startInput, run: startConversationFor },
  usage: { input: tokenInput, run: usageFor },
} as const;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

async function handle(request: Request, action: string) {
  const entry = ACTIONS[action as keyof typeof ACTIONS];
  if (!entry) return json({ error: "Not found." }, 404);
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();
  if (!token) return json({ error: "Log in first." }, 401);
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    // An empty body is fine for /memory.
  }
  const parsed = entry.input.safeParse({ ...body, token });
  if (!parsed.success) return json({ error: "Invalid request." }, 400);
  try {
    const run = entry.run as (data: z.infer<typeof entry.input>) => Promise<unknown>;
    return json(await run(parsed.data));
  } catch (error) {
    console.error(`/api/ora/${action} failed:`, error);
    const message = error instanceof Error ? error.message : "Something went wrong.";
    const unauthorized = message === "Not signed in.";
    return json(
      { error: unauthorized ? "Log in again." : "Something went wrong." },
      unauthorized ? 401 : 500,
    );
  }
}

export const Route = createFileRoute("/api/ora/$action")({
  server: {
    handlers: {
      POST: ({ request, params }) => handle(request, params.action),
    },
  },
});
