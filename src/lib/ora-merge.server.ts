import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

export type Memory = { user_profile: string | null; analysis: string | null };

const MergedMemory = z.object({
  user_profile: z.string(),
  analysis: z.string(),
});

const SYSTEM = `You keep the long-term memory of Ora, an AI acne coach (not a doctor).
You get Ora's earlier memory of one person and the notes from their newest conversation.
Write the updated memory.

user_profile: everything the person has shared about themselves across all conversations (age, gender, periods, acne story, routine and products, treatments tried and results, medicines, allergies, pregnancy, lifestyle, health conditions, how acne affects them). Keep every earlier fact unless the newest conversation changes it. Add new facts. When they conflict, use the newest and note the change briefly, for example "Stopped benzoyl peroxide (was using it before)". Use only what the person said. Don't guess.

analysis: Ora's reasoning about this person. Build on the earlier analysis: keep likely and ruled-out causes, and revise them with the new details. Keep safety concerns and anything that needs a doctor. Only include what Ora thought or said. Don't invent new conclusions.

Write short, plain sentences. If there is nothing for a field, write "None yet."`;

/** Whether the server can merge with Claude. Without a key, the newest notes replace the old ones. */
export function canMerge() {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

/** Fold one finished conversation into the person's memory. */
export async function mergeMemory(
  earlier: Memory,
  newest: Memory & { summary: string | null },
): Promise<Memory> {
  if (!canMerge()) {
    return {
      user_profile: newest.user_profile ?? earlier.user_profile,
      analysis: newest.analysis ?? earlier.analysis,
    };
  }
  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium", format: betaZodOutputFormat(MergedMemory) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          "<earlier_memory>",
          `<user_profile>${earlier.user_profile ?? "None yet."}</user_profile>`,
          `<analysis>${earlier.analysis ?? "None yet."}</analysis>`,
          "</earlier_memory>",
          "<newest_conversation>",
          `<summary>${newest.summary ?? "None."}</summary>`,
          `<user_profile>${newest.user_profile ?? "None."}</user_profile>`,
          `<analysis>${newest.analysis ?? "None."}</analysis>`,
          "</newest_conversation>",
        ].join("\n"),
      },
    ],
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("The memory merge returned no result.");
  }
  return response.parsed_output;
}
