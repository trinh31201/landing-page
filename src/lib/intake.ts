/**
 * Welcome questions shown before the first chat with Ora (same set as the mobile app).
 * The answers go to Ora as one chat message; Ora replies with what it heard and a first clue.
 */
export type IntakeQuestion = {
  id: string;
  /** Short label used in the message to Ora. */
  label: string;
  question: string;
  hint: string;
  /** Tap suggestions shown under the text box (tapping one fills it in). */
  suggestions?: string[];
  /** When set, the question is answered by tapping one of these instead of typing. */
  options?: string[];
};

export const INTAKE_QUESTIONS: IntakeQuestion[] = [
  {
    id: "why",
    label: "Why I’m trying Ora",
    question: "What made you want to try Ora?",
    hint: "Say it in your own words, or tap one below.",
    suggestions: [
      "A new breakout",
      "Nothing I’ve tried has worked",
      "A dermatologist visit is coming up",
      "I want to know what triggers it",
      "Just curious",
    ],
  },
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
    hint: "Pick the one that fits best. You can tell Ora more later.",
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
];

/** The first line of the message with the answers, so the chat can recognize it. */
export const INTAKE_MESSAGE_START = "Here are my answers to the welcome questions:";

/** The answers as one message to Ora, or null if every question was skipped. */
export function intakeMessage(answers: Record<string, string>) {
  const lines = INTAKE_QUESTIONS.filter((q) => answers[q.id]?.trim()).map(
    (q) => `${q.label}: ${answers[q.id].trim()}`,
  );
  return lines.length ? [INTAKE_MESSAGE_START, "", ...lines].join("\n") : null;
}

/** True when this message is Ora's first reply to the welcome answers. */
export function isIntakeReply(messages: { from: "ora" | "user"; text: string }[]) {
  const last = messages.at(-1);
  const before = messages.at(-2);
  return last?.from === "ora" && before?.from === "user" && before.text.startsWith(INTAKE_MESSAGE_START);
}

/**
 * A guest's answers, kept in this tab until they sign in, so they move into the new account.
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
