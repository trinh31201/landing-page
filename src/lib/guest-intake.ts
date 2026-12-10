import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * The welcome questions' Claude calls for guests on the Talk page (no sign-in needed): Ora's short
 * reaction to each answer, "Here's what I heard", and the first clue. Text only, no voice.
 * Each call counts toward a per-visitor limit (see guest-intake.server.ts).
 */
const answersInput = z.object({ answers: z.string().trim().min(1).max(8000) });

export const guestComment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ question: z.string().trim().min(1).max(500), answer: z.string().trim().min(1).max(4000) }))
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { commentOnAnswer } = await import("./ora-intake.server");
    return { comment: await commentOnAnswer(data.question, data.answer) };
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
