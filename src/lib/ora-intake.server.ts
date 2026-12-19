import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { env } from "./env.server";
import { canMerge } from "./ora-merge.server";

type Lang = "en" | "ja";

/** Added to a system prompt for people using the Japanese site. */
const IN_JAPANESE = `

Write everything for the person in natural, warm Japanese (です/ます form), even if parts of their answers are in English. Keep medicine and product names as they wrote them.`;
const inLang = (system: string, lang?: Lang) => (lang === "ja" ? system + IN_JAPANESE : system);

const IntakeSummary = z.object({
  points: z.array(z.string()).min(1).max(3),
});

const SYSTEM = `You are Ora, a warm AI acne coach (not a doctor).
A new person just answered your welcome questions in their own words.
Sum up what you heard in 3 short points (fewer only if they said very little), so they can check you got it right.

- Talk to them: "you" and "your".
- Each point is one short, plain sentence, about 12 words or fewer.
- Put the most useful facts first: what helped or made it worse, when it was better, when it flares, where it is.
- Use only what they said. Don't guess, give advice or name a cause.
- Keep their words for medicines and products.`;

/** Ora's short "Here's what I heard" points for a new person's welcome answers. */
export async function summarizeIntake(answers: string, lang?: Lang): Promise<string[]> {
  if (!canMerge()) throw new Error("Summaries aren't set up.");
  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 2000,
    output_config: { effort: "low", format: betaZodOutputFormat(IntakeSummary) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: inLang(SYSTEM, lang),
    messages: [{ role: "user", content: `<answers>\n${answers}\n</answers>` }],
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("The summary returned no result.");
  }
  return response.parsed_output.points;
}

const FirstClue = z.object({
  title: z.string(),
  quote: z.string(),
  why: z.string(),
  others: z.array(z.object({ title: z.string(), why: z.string() })),
});
export type FirstClue = z.infer<typeof FirstClue>;

const CLUE_SYSTEM = `You are Ora, a warm AI acne coach (not a doctor). You help people find what may be triggering their facial acne.
A new person answered your welcome questions and confirmed your summary. Give them their first clue: the one possible trigger that best fits what they told you, plus 2 other possible clues worth keeping in mind.

title: the clue as a short sentence about them with "may", for example "Your breakouts may follow your cycle". About 8 words or fewer.
quote: the person's own words that point most to the clue, copied exactly from one of their answers, about 20 words or fewer. Empty if nothing fits.
why: 1 or 2 short sentences on what else in their answers points to it, ending with what it may point to, for example "Together, that may point to hormones."
others: exactly 2 other possible triggers, less likely than the main clue but still based on something in their answers, most likely first. Each has a short title in the same style, about 6 words or fewer, for example "Stress may make it worse", and a why of one short sentence on what in their answers points to it (shown if they tap it to look at it instead). Don't repeat the main clue.

Rules:
- It's a clue, not a diagnosis: say "may" or "might". Don't suggest what to do yet; you'll work that out together if they agree.
- Only triggers and advice with real evidence for acne. No detoxes, cleanses or unproven treatments.
- Never suggest prescription medicines, doses, supplements or brands, or starting, stopping or changing a medicine.
- Talk to them: "you" and "your". Everyday words, warm and plain. No markdown.`;

/** Ora's first clue for a new person, from their welcome answers and the summary they confirmed. */
export async function firstClue(answers: string, lang?: Lang): Promise<FirstClue> {
  if (!canMerge()) throw new Error("Clues aren't set up.");
  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    output_config: { effort: "medium", format: betaZodOutputFormat(FirstClue) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: inLang(CLUE_SYSTEM, lang),
    messages: [{ role: "user", content: `<answers>\n${answers}\n</answers>` }],
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("The clue returned no result.");
  }
  const clue = response.parsed_output;
  // The quote must be their own words: drop it if it isn't in their answers.
  const quote = clue.quote.trim().replace(/^["“]|["”]$/g, "");
  const said = (text: string) => text.toLowerCase().replace(/\s+/g, " ");
  return {
    ...clue,
    quote: quote && said(answers).includes(said(quote)) ? quote : "",
    others: clue.others.slice(0, 2),
  };
}

const COMMENT_SYSTEM = `You are Ora, a warm AI acne coach (not a doctor), asking a new person a few welcome questions.
They just answered one. Write one short, warm sentence reacting to what they said, before the next question.

- About 15 words or fewer. Talk to them: "you" and "your".
- Show you heard something specific in their answer, or acknowledge how it feels.
- No questions, advice, causes or diagnoses. The app asks the next question itself.
- No praise like "great answer". No markdown.
- If the answer is unclear or not about their skin, just thank them kindly.`;

/** Ora's one-sentence reaction to a welcome answer, shown before the next question. */
export async function commentOnAnswer(question: string, answer: string, lang?: Lang): Promise<string> {
  if (!canMerge()) throw new Error("Comments aren't set up.");
  const client = new Anthropic();
  const response = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 200,
    thinking: { type: "disabled" },
    output_config: { effort: "low" },
    system: inLang(COMMENT_SYSTEM, lang),
    messages: [
      {
        role: "user",
        content: `<question>${question}</question>\n<answer>${answer}</answer>`,
      },
    ],
  });
  const text = response.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join(" ")
    .trim();
  if (response.stop_reason === "refusal" || !text)
    throw new Error("The comment returned no result.");
  return text;
}

/** Ora's voice and settings, the same as the ElevenLabs agent uses. */
const ORA_VOICE_ID = "l4Coq6695JDX9xtLqXDE";
/** Ora's Japanese voice, the same as the agent's Japanese preset. */
const ORA_VOICE_ID_JA = "pdJqk51tDVoes2IzwOyU";
const ORA_VOICE_MODEL = "eleven_v4_turbo";

/** Ora's voice saying a welcome question (and its reaction to the last answer), as base64 MP3. */
export async function speakIntake(text: string, lang?: Lang): Promise<string> {
  const key = env("ELEVENLABS_API_KEY");
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set on the server.");
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${lang === "ja" ? ORA_VOICE_ID_JA : ORA_VOICE_ID}?output_format=mp3_44100_64`,
    {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({
        text,
        model_id: ORA_VOICE_MODEL,
        voice_settings: { stability: 0.7, similarity_boost: 0.75, speed: 1 },
      }),
    },
  );
  if (!response.ok) throw new Error(`Text to speech failed (${response.status}).`);
  return Buffer.from(await response.arrayBuffer()).toString("base64");
}

/** What the person said in a short recording (base64 audio), using ElevenLabs speech to text. */
export async function transcribeIntake(audio: string, type: string, lang?: Lang): Promise<string> {
  const key = env("ELEVENLABS_API_KEY");
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set on the server.");
  const form = new FormData();
  form.append("model_id", "scribe_v2");
  form.append("tag_audio_events", "false");
  if (lang === "ja") form.append("language_code", "jpn");
  // Name the file for its format: the app sends m4a, browsers usually webm (Chrome) or mp4 (Safari).
  const extension = type.includes("webm") ? "webm" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "m4a";
  form.append("file", new Blob([Buffer.from(audio, "base64")], { type }), `recording.${extension}`);
  const response = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": key },
    body: form,
  });
  if (!response.ok) throw new Error(`Speech to text failed (${response.status}).`);
  const data = (await response.json()) as { text?: string };
  return (data.text ?? "").trim();
}
