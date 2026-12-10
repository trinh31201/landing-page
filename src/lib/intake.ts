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
};

export const INTAKE_QUESTIONS: IntakeQuestion[] = [
  {
    id: "story",
    label: "My acne so far",
    question: "Tell me briefly about your acne so far.",
    hint: "For example: when it started, how bad it’s been, and if it ever cleared up.",
  },
  {
    id: "helped",
    label: "What’s helped and what hasn’t",
    question: "What’s helped before, and what hasn’t?",
    hint: "For example: creams, prescription medicines, routines, and what happened.",
  },
  {
    id: "better",
    label: "When my skin was last better",
    question: "When was your skin last clear or better, and what was different then?",
    hint: "For example: a calmer time, a different routine, starting or stopping a medicine.",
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
  },
  {
    id: "now",
    label: "My skin right now",
    question: "What’s your skin like right now, and what are you using?",
    hint: "For example: where on your face, red or small bumps, and which products and for how long.",
  },
  {
    id: "why",
    label: "Why I'm trying Ora",
    question: "What made you want to try Ora?",
    hint: "Tell me in your own words, or tap any that fit.",
    options: ["Nothing has worked so far", "I want to know why it happens", "I want a personal coach"],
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

/**
 * A guest's answers and clue, kept in this tab until they sign in, so they move into the new account.
 * sessionStorage survives the Google sign-in redirect in the same tab, and nothing else.
 */
const PENDING_KEY = "ora-pending-intake";

export function keepForSignIn(text: string) {
  try {
    sessionStorage.setItem(PENDING_KEY, text);
  } catch {
    // Private mode: the answers just won't carry over.
  }
}

export function takeKeptAnswers() {
  try {
    const text = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    return text;
  } catch {
    return null;
  }
}
