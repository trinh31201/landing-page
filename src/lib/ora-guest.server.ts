import { createClient } from "@supabase/supabase-js";
import type { FirstClue } from "./ora-intake.server";
import { userClient } from "./ora-memory.server";

/**
 * Guests' welcome answers and clue, kept for 90 days (see 0008_ora_guest_intakes.sql and the
 * privacy policy). Saving is best effort: if it fails, the guest still gets their clue.
 */
const KEEP_DAYS = 90;

function admin() {
  const url = process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

/** One row per run through the questions; finding the clue again updates the same row. */
export async function saveGuestIntake(id: string, answers: string, clue: FirstClue) {
  const db = admin();
  if (!db) return;
  try {
    const now = new Date().toISOString();
    const { error } = await db.from("ora_guest_intakes").upsert({ id, answers, clue, updated_at: now });
    if (error) throw error;
    // Drop rows past the keep period while we're here.
    const cutoff = new Date(Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000).toISOString();
    await db.from("ora_guest_intakes").delete().lt("created_at", cutoff);
    await db.from("ora_guest_answers").delete().lt("created_at", cutoff);
  } catch (error) {
    console.error("Couldn't save guest answers", error);
  }
}

/** One answer, saved when the guest taps Continue; changing it later updates the same row. */
export async function saveGuestAnswer(a: {
  guestId: string;
  questionId: string;
  question: string;
  answer: string;
  step: number;
}) {
  const db = admin();
  if (!db) return;
  const { error } = await db.from("ora_guest_answers").upsert({
    guest_id: a.guestId,
    question_id: a.questionId,
    step: a.step,
    question: a.question,
    answer: a.answer,
    updated_at: new Date().toISOString(),
  });
  if (error) console.error("Couldn't save a guest answer", error);
}

/** After a guest signs in: link their run to the account (only rows not linked to someone else). */
export async function linkGuestIntake(token: string, id: string) {
  const { userId } = await userClient(token);
  const db = admin();
  if (!db) return;
  const { error } = await db.from("ora_guest_intakes").update({ user_id: userId }).eq("id", id).is("user_id", null);
  if (error) console.error("Couldn't link guest answers", error);
  const linked = await db.from("ora_guest_answers").update({ user_id: userId }).eq("guest_id", id).is("user_id", null);
  if (linked.error) console.error("Couldn't link guest answers", linked.error);
}
