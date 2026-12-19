import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * The welcome questions' Claude calls for guests on the Talk page (no sign-in needed): Ora's short
 * reaction to each answer (with Ora's voice), "Here's what I heard", the first clue, and speech to
 * text for answers they say out loud.
 * Each call counts toward a per-visitor limit (see guest-intake.server.ts).
 */
const lang = z.enum(["en", "ja"]).optional();
const answersInput = z.object({ answers: z.string().trim().min(1).max(8000), lang });

export const guestComment = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ question: z.string().trim().min(1).max(500), answer: z.string().trim().min(1).max(4000), lang }),
  )
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { commentOnAnswer, speakIntake } = await import("./ora-intake.server");
    const comment = await commentOnAnswer(data.question, data.answer, data.lang);
    // Ora's voice for the reaction, in the same request. Without it, the page shows the text only.
    const audio = await speakIntake(comment, data.lang).catch(() => null);
    return { comment, audio };
  });

export const guestSummary = createServerFn({ method: "POST" })
  .inputValidator(answersInput)
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { summarizeIntake } = await import("./ora-intake.server");
    return { points: await summarizeIntake(data.answers, data.lang) };
  });

export const guestClue = createServerFn({ method: "POST" })
  .inputValidator(answersInput.extend({ guestId: z.string().uuid().optional() }))
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { firstClue } = await import("./ora-intake.server");
    const clue = await firstClue(data.answers, data.lang);
    // Keep the answers and clue for the founder (90 days); a failure here never blocks the clue.
    if (data.guestId) {
      const { saveGuestIntake } = await import("./ora-guest.server");
      await saveGuestIntake(data.guestId, data.answers, clue);
    }
    return { clue };
  });

/** One welcome answer, saved as the guest taps Continue, so answers are kept even if they stop partway. */
export const guestSaveAnswer = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      guestId: z.string().uuid(),
      questionId: z.string().min(1).max(40),
      question: z.string().trim().min(1).max(500),
      answer: z.string().trim().min(1).max(4000),
      step: z.number().int().min(1).max(50),
    }),
  )
  .handler(async ({ data }) => {
    const { saveGuestAnswer } = await import("./ora-guest.server");
    await saveGuestAnswer(data);
    return { ok: true };
  });

/** After a guest signs in: link the answers they gave as a guest to their account. */
export const linkGuestIntake = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: z.string().min(1), guestId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { linkGuestIntake } = await import("./ora-guest.server");
    await linkGuestIntake(data.token, data.guestId);
    return { ok: true };
  });

export const guestTranscribe = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      // Under Vercel's 4.5 MB request limit: a couple of minutes of speech.
      audio: z.string().min(1).max(4_000_000),
      type: z.string().regex(/^audio\/[\w.+-]+$/),
      lang,
    }),
  )
  .handler(async ({ data }) => {
    const { checkGuestLimit } = await import("./guest-intake.server");
    checkGuestLimit();
    const { transcribeIntake } = await import("./ora-intake.server");
    return { text: await transcribeIntake(data.audio, data.type, data.lang) };
  });
