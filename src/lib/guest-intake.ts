import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * The welcome questions' Claude calls for guests on the Talk page (no sign-in needed): Ora's short
 * reaction to each answer (with Ora's voice), "Here's what I heard", the first clue, and speech to
 * text for answers they say out loud.
 * Each call counts toward a per-visitor limit (see guest-intake.server.ts).
 */
const answersInput = z.object({ answers: z.string().trim().min(1).max(8000) });

export const guestComment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ question: z.string().trim().min(1).max(500), answer: z.string().trim().min(1).max(4000) }))
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { commentOnAnswer, speakIntake } = await import("./ora-intake.server");
    const comment = await commentOnAnswer(data.question, data.answer);
    // Ora's voice for the reaction, in the same request. Without it, the page shows the text only.
    const audio = await speakIntake(comment).catch(() => null);
    return { comment, audio };
  });

export const guestSummary = createServerFn({ method: "POST" })
  .inputValidator(answersInput)
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { summarizeIntake } = await import("./ora-intake.server");
    return { points: await summarizeIntake(data.answers) };
  });

export const guestClue = createServerFn({ method: "POST" })
  .inputValidator(answersInput)
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { firstClue } = await import("./ora-intake.server");
    return { clue: await firstClue(data.answers) };
  });

export const guestTranscribe = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      // Under Vercel's 4.5 MB request limit: a couple of minutes of speech.
      audio: z.string().min(1).max(4_000_000),
      type: z.string().regex(/^audio\/[\w.+-]+$/),
    }),
  )
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { transcribeIntake } = await import("./ora-intake.server");
    return { text: await transcribeIntake(data.audio, data.type) };
  });
