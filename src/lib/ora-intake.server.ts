import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { canMerge } from "./ora-merge.server";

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
export async function summarizeIntake(answers: string): Promise<string[]> {
  if (!canMerge()) throw new Error("Summaries aren't set up.");
  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 2000,
    output_config: { effort: "low", format: betaZodOutputFormat(IntakeSummary) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content: `<answers>\n${answers}\n</answers>` }],
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("The summary returned no result.");
  }
  return response.parsed_output.points;
}
