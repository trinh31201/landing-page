import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Welcome questions for guests on the Talk page: the same set, order and wording as the mobile app.
 * Guests don't chat with Ora here: they get Ora's reactions, "Here's what I heard" and their first
 * clue, then sign in to save it. The answers then go to Ora as the first message in their account.
 */
export type IntakeQuestion = {
  id: string;
  /** Short label used in the message to Ora. */
  label: string;
  question: string;
  hint: string;
  /** Quick picks under the text box; they can tap any that fit and add their own words. */
  options?: string[];
  /** The same question in Japanese, for /ja/talk. The label and English question still go to Ora. */
  ja: { question: string; hint: string; options?: string[] };
};

export const INTAKE_QUESTIONS: IntakeQuestion[] = [
  {
    id: "story",
    label: "My acne so far",
    question: "Tell me briefly about your acne so far.",
    hint: "For example: when it started, how bad it’s been, and if it ever cleared up.",
    ja: {
      question: "これまでのニキビについて、簡単に教えてください。",
      hint: "例：いつから始まったか、どのくらいひどかったか、きれいになったことはあるか。",
    },
  },
  {
    id: "helped",
    label: "What’s helped and what hasn’t",
    question: "What’s helped before, and what hasn’t?",
    hint: "For example: creams, prescription medicines, routines, and what happened.",
    ja: {
      question: "これまで効いたもの、効かなかったものは何ですか？",
      hint: "例：塗り薬、処方薬、スキンケアの習慣と、そのときどうなったか。",
    },
  },
  {
    id: "better",
    label: "When my skin was last better",
    question: "When was your skin last clear or better, and what was different then?",
    hint: "For example: a calmer time, a different routine, starting or stopping a medicine.",
    ja: {
      question: "最後に肌がきれいだった、または調子がよかったのはいつですか？そのとき何が違いましたか？",
      hint: "例：落ち着いていた時期、違うスキンケア、薬を始めた・やめたなど。",
    },
  },
  {
    id: "flares",
    label: "When it flares up",
    question: "When do your breakouts usually flare up?",
    hint: "Tell me in your own words, or tap any that fit.",
    options: [
      "Before my period",
      "During stressful weeks",
      "When the season changes",
      "After trying a new product",
      "No clear pattern",
    ],
    ja: {
      question: "ニキビが悪化しやすいのはどんなときですか？",
      hint: "自分の言葉で書くか、当てはまるものをタップしてください。",
      options: ["生理前", "ストレスの多い時期", "季節の変わり目", "新しいスキンケア用品を使ったあと", "特にパターンはない"],
    },
  },
  {
    id: "now",
    label: "My skin right now",
    question: "What’s your skin like right now, and what are you using?",
    hint: "For example: where on your face, red or small bumps, and which products and for how long.",
    ja: {
      question: "今の肌の状態と、使っているものを教えてください。",
      hint: "例：顔のどのあたりか、赤いニキビか小さなぶつぶつか、どの製品をどのくらい使っているか。",
    },
  },
  {
    id: "why",
    label: "Why I'm trying Ora",
    question: "What made you want to try Ora?",
    hint: "Tell me in your own words, or tap any that fit.",
    options: ["Nothing has worked so far", "I want to know why it happens", "I want a personal coach"],
    ja: {
      question: "Oraを試してみようと思ったきっかけは何ですか？",
      hint: "自分の言葉で書くか、当てはまるものをタップしてください。",
      options: ["今まで何も効かなかった", "なぜできるのか知りたい", "自分専用のコーチがほしい"],
    },
  },
];

/** The first line of the message with the answers, so the chat can recognize it. */
export const INTAKE_MESSAGE_START = "Here are my answers to the welcome questions:";

/** One question's answer: the quick picks tapped, then the person's own words. */
export function answerText(picks: string[] | undefined, text: string | undefined) {
  const tapped = picks?.length ? `${picks.join(", ")}.` : "";
  return [tapped, text?.trim() ?? ""].filter(Boolean).join(" ");
}

export type ClueIdea = { title: string; why: string; quote?: string };
export type FirstClue = { title: string; quote: string; why: string; others?: ClueIdea[] };

export type IntakeExtras = {
  /** What they said on "What's not quite right?", oldest first. */
  fixes?: string[];
  /** The summary they said was right. */
  confirmed?: string[];
  clue?: FirstClue;
  /** They tapped one of the other possible clues to look at it instead of Ora's first pick. */
  picked?: boolean;
  /** Their answer on the clue card. */
  reply?: string;
};

/** The answers (and what came after them) as one message to Ora, the same as the app sends. */
export function intakeMessage(
  answers: Record<string, string>,
  picks: Record<string, string[]>,
  { fixes, confirmed, clue, picked, reply }: IntakeExtras = {},
) {
  const lines = INTAKE_QUESTIONS.map((q) => [q.label, answerText(picks[q.id], answers[q.id])])
    .filter(([, answer]) => answer)
    .map(([label, answer]) => `${label}: ${answer}`);
  const fixed = fixes?.length
    ? ["", "Corrections I gave after your first summary:", ...fixes.map((fix) => `- ${fix}`)]
    : [];
  const check = confirmed?.length
    ? ["", "You summed it up as:", ...confirmed.map((point) => `- ${point}`), "I said that's right."]
    : [];
  const shown = clue
    ? [
        "",
        `You showed me my first clue: ${clue.title}. ${clue.why}`,
        ...(picked ? ["(I picked this one from the other possible clues you showed me.)"] : []),
        ...(clue.others?.length
          ? ["Other possible clues you showed me:", ...clue.others.map((o) => `- ${o.title}. ${o.why}`)]
          : []),
      ]
    : [];
  const answer = reply ? ["", `I said: ${reply}`] : [];
  return [INTAKE_MESSAGE_START, "", ...lines, ...fixed, ...check, ...shown, ...answer].join("\n");
}

/** One saved answer, the same shape the app saves to ora_intake_answers. */
export type KeptAnswer = { question_id: string; question: string; answer: string; picks: string[] };

/** What a guest did before signing in, so the clue card can show again and everything moves into the account. */
export type KeptIntake = {
  answers: Record<string, string>;
  picks: Record<string, string[]>;
  fixes: string[];
  confirmed?: string[];
  clue?: FirstClue;
  picked?: boolean;
  /** Their answer on the clue card, once they've given it. */
  reply?: string;
  /** The id of this run's saved guest answers, so signing in links them to the account. */
  guestId?: string;
};

/** The message for Ora, the same as the app sends. */
export function keptMessage(kept: KeptIntake) {
  const { answers, picks, ...extras } = kept;
  return intakeMessage(answers, picks, extras);
}

/** Each question's answer, then each correction (fix_1, fix_2…), ready to save. */
export function keptAnswers({ answers, picks, fixes }: KeptIntake) {
  const rows: KeptAnswer[] = INTAKE_QUESTIONS.filter((q) => answerText(picks[q.id], answers[q.id])).map((q) => ({
    question_id: q.id,
    question: q.question,
    answer: answers[q.id]?.trim() ?? "",
    picks: picks[q.id] ?? [],
  }));
  fixes.forEach((fix, i) =>
    rows.push({ question_id: `fix_${i + 1}`, question: "What’s not quite right?", answer: fix, picks: [] }),
  );
  return rows;
}

/**
 * A guest's answers and clue, kept in this tab until they sign in, so they move into the new account.
 * sessionStorage survives the Google sign-in redirect in the same tab, and nothing else.
 */
const PENDING_KEY = "ora-pending-intake";

export function keepForSignIn(kept: KeptIntake) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(kept));
  } catch {
    // Private mode: the answers just won't carry over.
  }
}

/** The kept answers, if any, without removing them. */
export function peekKeptAnswers(): KeptIntake | null {
  try {
    const text = sessionStorage.getItem(PENDING_KEY);
    if (!text) return null;
    const kept = JSON.parse(text) as Partial<KeptIntake>;
    if (!kept.answers || typeof kept.answers !== "object") return null;
    return { answers: kept.answers, picks: kept.picks ?? {}, fixes: kept.fixes ?? [], ...kept } as KeptIntake;
  } catch {
    return null;
  }
}

/** The kept answers, removed from the tab so they're only used once. */
export function takeKeptAnswers(): KeptIntake | null {
  const kept = peekKeptAnswers();
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Nothing to remove.
  }
  return kept;
}

/**
 * After a guest signs in: mark the welcome questions as done on the account (the same mark the app
 * uses, so the app won't ask again) and save each answer to ora_intake_answers. Errors are logged,
 * not shown: the answers still go to Ora in the chat.
 */
export async function saveKeptIntake(supabase: SupabaseClient, kept: KeptIntake) {
  const rows = keptAnswers(kept);
  const marked = await supabase.auth.updateUser({
    data: { ora_intake_at: new Date().toISOString(), ora_intake_skipped: false },
  });
  if (marked.error) console.warn("Couldn’t mark the welcome questions as done:", marked.error.message);
  if (!rows.length) return;
  const updated_at = new Date().toISOString();
  const { error } = await supabase
    .from("ora_intake_answers")
    .upsert(rows.map((row) => ({ ...row, updated_at })), { onConflict: "user_id,question_id" });
  if (error) console.warn("Couldn’t save the welcome answers:", error.message);
}
