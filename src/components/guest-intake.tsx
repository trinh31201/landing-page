import { useState } from "react";
import { ArrowLeft, Lightbulb } from "lucide-react";
import { INTAKE_QUESTIONS, intakeMessage } from "@/lib/intake";

type Step = "start" | number | "reading";

const CARD_ROWS = [
  "Why you’re here",
  "Your acne story",
  "What’s helped before",
  "When it was better",
  "When it flares",
  "Your skin right now",
];
const BAR_WIDTHS = ["56%", "82%", "68%", "74%", "50%", "62%"];

/**
 * "Let's get to know your skin": an intro card, the welcome questions one at a time,
 * then a short "Reading your story…". Calls onDone with the answers as one message for Ora,
 * or onSkip if they'd rather just talk.
 */
export function GuestIntake({ onDone, onSkip }: { onDone: (message: string | null) => void; onSkip: () => void }) {
  const [step, setStep] = useState<Step>("start");
  const [answers, setAnswers] = useState<Record<string, string>>({});

  function finish() {
    setStep("reading");
    const message = intakeMessage(answers);
    // A short pause so "Reading your story…" doesn't just flash.
    window.setTimeout(() => onDone(message), 1200);
  }

  if (step === "reading") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-5 text-center">
        <span className="relative flex size-40 items-center justify-center" aria-hidden="true">
          <span className="absolute inset-0 animate-pulse rounded-full bg-[#DDEBFA] motion-reduce:animate-none" />
          <span className="absolute size-28 rounded-full bg-[#EAF3FC]" />
          <img src="/ora-logo.png" alt="" width={72} height={72} className="relative size-18 object-contain" />
        </span>
        <p className="mt-8 font-display text-2xl font-semibold text-[#163049]" role="status">
          Reading your story…
        </p>
      </main>
    );
  }

  if (step === "start") {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col overflow-y-auto px-5 pb-6 sm:px-8">
        <h1 className="mt-4 font-display text-3xl font-semibold leading-tight text-[#163049]">
          Let’s get to know your skin, so I can find your first clue.
        </h1>
        <div className="mt-6 flex flex-col gap-3.5 rounded-3xl bg-[#F3F8FD] p-5" aria-hidden="true">
          {CARD_ROWS.map((label, i) => (
            <div key={label}>
              <p className="text-sm text-[#5B7189]">{label}</p>
              <span className="mt-2 block h-2.5 rounded-full bg-[#D6E7F7]" style={{ width: BAR_WIDTHS[i] }} />
            </div>
          ))}
          <p className="mt-1 flex items-center gap-2.5 rounded-2xl bg-[#2D6DAE] px-4 py-3.5 font-bold text-white">
            <Lightbulb className="size-5" aria-hidden="true" />
            Your first clue
          </p>
        </div>
        <p className="mt-3 text-center text-sm text-[#5B7189]">
          {INTAKE_QUESTIONS.length} quick questions · about 3 minutes
        </p>
        <div className="mt-auto flex flex-col gap-2.5 pt-6">
          <button
            type="button"
            onClick={() => setStep(0)}
            className="h-14 rounded-full bg-[#163049] text-lg font-semibold text-white hover:bg-[#0F2236]"
          >
            Let’s go
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="h-14 rounded-full bg-[#EAF3FC] text-base font-semibold text-[#163049] hover:bg-[#D6E7F7]"
          >
            I’d rather just talk
          </button>
        </div>
      </main>
    );
  }

  const q = INTAKE_QUESTIONS[step];
  const answer = answers[q.id] ?? "";
  const last = step === INTAKE_QUESTIONS.length - 1;
  const setAnswer = (text: string) => setAnswers((all) => ({ ...all, [q.id]: text }));
  const next = () => (last ? finish() : setStep(step + 1));
  const inputId = `intake-${q.id}`;

  return (
    <main className="mx-auto flex w-full max-w-lg min-h-0 flex-1 flex-col px-5 pb-6 sm:px-8">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => setStep(step === 0 ? "start" : step - 1)}
          aria-label="Back"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#EAF3FC] text-[#163049] hover:bg-[#D6E7F7]"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>
        <div className="flex-1">
          <div
            className="flex gap-1.5"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={INTAKE_QUESTIONS.length}
            aria-valuenow={step + 1}
            aria-label="Progress"
          >
            {INTAKE_QUESTIONS.map((item, i) => (
              <span key={item.id} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-[#2D6DAE]" : "bg-[#D6E7F7]"}`} />
            ))}
          </div>
          <p className="mt-1.5 text-center text-sm text-[#5B7189]">
            Question {step + 1} of {INTAKE_QUESTIONS.length}
          </p>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <label htmlFor={q.options ? undefined : inputId} className="mt-6 block font-display text-3xl font-semibold leading-tight text-[#163049]">
          {q.question}
        </label>
        <p className="mt-2.5 text-base leading-relaxed text-[#3E5873]">{q.hint}</p>

        {q.options ? (
          <div className="mt-6 flex flex-col gap-2.5" role="radiogroup" aria-label={q.question}>
            {q.options.map((option) => {
              const chosen = answer === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  onClick={() => setAnswer(option)}
                  className={`min-h-14 rounded-full border-2 px-5 text-lg font-semibold text-[#163049] ${
                    chosen ? "border-[#2D6DAE] bg-[#EAF3FC]" : "border-transparent bg-[#F3F8FD] hover:bg-[#EAF3FC]"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <textarea
              id={inputId}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="Type your answer"
              rows={6}
              className="mt-5 w-full resize-none rounded-3xl bg-[#F3F8FD] p-4 text-lg leading-relaxed text-[#163049] placeholder:text-[#5B7189] focus:outline-2 focus:outline-[#2D6DAE]"
            />
            {q.suggestions ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {q.suggestions.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => setAnswer(text)}
                    className={`min-h-10 rounded-full border-2 px-3.5 text-[15px] font-semibold text-[#163049] ${
                      answer === text ? "border-[#2D6DAE] bg-[#EAF3FC]" : "border-transparent bg-[#EAF3FC] hover:bg-[#D6E7F7]"
                    }`}
                  >
                    {text}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>

      <div className="flex flex-col gap-1.5 pt-4">
        <button
          type="button"
          onClick={next}
          disabled={!answer.trim()}
          className="h-14 rounded-full bg-[#163049] text-lg font-semibold text-white hover:bg-[#0F2236] disabled:cursor-not-allowed disabled:bg-[#EAF3FC] disabled:text-[#8EA3B8]"
        >
          {last ? "Done" : "Continue"}
        </button>
        <button type="button" onClick={next} className="h-11 text-[15px] font-semibold text-[#5B7189] hover:text-[#163049]">
          Skip this one
        </button>
      </div>
    </main>
  );
}
