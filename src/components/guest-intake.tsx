import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, Lightbulb } from "lucide-react";
import { guestClue, guestComment, guestSummary } from "@/lib/guest-intake";
import {
  answerText,
  INTAKE_QUESTIONS,
  intakeMessage,
  keepForSignIn,
  type FirstClue,
  type IntakeQuestion,
  type KeptIntake,
} from "@/lib/intake";
import { getSupabase } from "@/lib/supabase";

type Step = "start" | number | "check" | "fix" | "reading" | "clue";

const CARD_ROWS = [
  "Your acne story",
  "What’s helped before",
  "When it was better",
  "When it flares",
  "Your skin right now",
  "Why you’re here",
];
const BAR_WIDTHS = ["82%", "68%", "74%", "50%", "62%", "58%"];

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/**
 * "Let's get to know your skin" for guests, the same as the mobile app: an intro card, 6 questions
 * (Ora's short reaction to each answer leads into the next question), "Here's what I heard", and
 * their first clue with other possible clues. There's no chat with Ora here: the clue card asks them
 * to sign in with Google, and the answers and clue go to Ora in their new account.
 */
export function GuestIntake() {
  const [step, setStep] = useState<Step>("start");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  // Ora's reaction to each answer, and the exact answer it was written for.
  const [comments, setComments] = useState<Record<string, { for: string; comment: string | null }>>({});
  const asked = useRef<Record<string, { text: string; ready: Promise<void> }>>({});
  const [advancing, setAdvancing] = useState(false);
  const [points, setPoints] = useState<string[] | null>(null);
  const [fixes, setFixes] = useState<string[]>([]);
  const [fixText, setFixText] = useState("");
  const [clue, setClue] = useState<FirstClue | null>(null);
  const [picked, setPicked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestComment = useCallback((q: IntakeQuestion, text: string) => {
    const previous = asked.current[q.id];
    if (previous?.text === text) return previous.ready;
    const ready = guestComment({ data: { question: q.question, answer: text } })
      .then(({ comment }) => setComments((all) => ({ ...all, [q.id]: { for: text, comment } })))
      .catch(() => setComments((all) => ({ ...all, [q.id]: { for: text, comment: null } })));
    asked.current[q.id] = { text, ready };
    return ready;
  }, []);

  // Write Ora's reaction while they're still typing, so Continue is usually instant.
  const typing = typeof step === "number" && step < INTAKE_QUESTIONS.length - 1 ? INTAKE_QUESTIONS[step] : null;
  const typingText = typing ? answerText(picks[typing.id], answers[typing.id]) : "";
  useEffect(() => {
    if (!typing || !typingText) return;
    const timer = window.setTimeout(() => void requestComment(typing, typingText), 500);
    return () => window.clearTimeout(timer);
  }, [typing, typingText, requestComment]);

  async function read(withFixes = fixes) {
    setError(null);
    setPoints(null);
    setStep("check");
    try {
      const { points } = await guestSummary({ data: { answers: intakeMessage(answers, picks, { fixes: withFixes }) } });
      setPoints(points);
    } catch {
      // Without a summary, go straight to the clue.
      void findClue();
    }
  }

  async function findClue(confirmed?: string[]) {
    setError(null);
    setStep("reading");
    try {
      const [{ clue }] = await Promise.all([
        guestClue({ data: { answers: intakeMessage(answers, picks, { fixes, confirmed }) } }),
        wait(1500),
      ]);
      setClue(clue);
      setPicked(false);
      setStep("clue");
    } catch (e) {
      setError(
        e instanceof Error && e.message.includes("Too many")
          ? "You’ve tried this a few times already. Please try again in an hour."
          : "I couldn’t find your clue just now. Please try again.",
      );
    }
  }

  async function saveAndSignIn() {
    if (!clue) return;
    setError(null);
    keepForSignIn({ answers, picks, fixes, confirmed: points ?? undefined, clue, picked });
    const supabase = getSupabase();
    const result = await supabase?.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href.split("#")[0] },
    });
    if (!supabase || result?.error) setError("Google sign-in didn’t start. Please try again.");
  }

  if (step === "start") {
    return (
      <Screen>
        <div className="min-h-0 flex-1 overflow-y-auto">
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
        </div>
        <Footer>
          <Button onClick={() => setStep(0)}>Let’s go</Button>
        </Footer>
      </Screen>
    );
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
          {error ? "Something got in the way" : "Reading your story…"}
        </p>
        {error ? (
          <>
            <p role="alert" className="mt-3 max-w-sm text-[#3E5873]">
              {error}
            </p>
            <div className="mt-6 flex w-full max-w-sm flex-col gap-2.5">
              <Button onClick={() => void findClue(points ?? undefined)}>Try again</Button>
              <Button kind="soft" onClick={() => setStep("check")}>
                Back
              </Button>
            </div>
          </>
        ) : null}
      </main>
    );
  }

  if (step === "check" || step === "fix") {
    const fixing = step === "fix";
    const heard = (
      <>
        <h1 className="mt-6 font-display text-3xl font-semibold leading-tight text-[#163049]">Here’s what I heard.</h1>
        <p className="mt-2.5 text-base leading-relaxed text-[#3E5873]">
          {points ? "Did I get it right?" : "One moment…"}
        </p>
        <div className="mt-5 rounded-3xl bg-[#F3F8FD] px-5 py-2" aria-busy={!points}>
          {points
            ? points.map((point, i) => (
                <div key={i} className={`flex gap-3.5 py-3.5 ${i > 0 ? "border-t border-[#D6E7F7]" : ""}`}>
                  <span className="mt-2.5 size-2 shrink-0 rounded-full bg-[#2D6DAE]" aria-hidden="true" />
                  <p className="text-lg leading-relaxed text-[#163049]">{point}</p>
                </div>
              ))
            : [86, 70, 78].map((width, i) => (
                <div key={i} className={`py-4 ${i > 0 ? "border-t border-[#D6E7F7]" : ""}`}>
                  <span
                    className="block h-3 animate-pulse rounded-full bg-[#D6E7F7] motion-reduce:animate-none"
                    style={{ width: `${width}%` }}
                  />
                </div>
              ))}
        </div>
      </>
    );
    return (
      <Screen>
        <TopBar
          onBack={() => (fixing ? setStep("check") : setStep(INTAKE_QUESTIONS.length - 1))}
          progress={<Segments full={2} half />}
          label="Checking your answers"
        />
        <div className="min-h-0 flex-1 overflow-y-auto">
          {heard}
          {fixing ? (
            <>
              <label htmlFor="intake-fix" className="mt-8 block font-display text-2xl font-semibold text-[#163049]">
                What’s not quite right?
              </label>
              <p className="mt-2 text-base leading-relaxed text-[#3E5873]">
                Just tell me, and I’ll fix it before I look for your clue.
              </p>
              <textarea
                id="intake-fix"
                value={fixText}
                onChange={(event) => setFixText(event.target.value)}
                placeholder="Type what I got wrong"
                rows={4}
                className="mt-4 w-full resize-none rounded-3xl bg-[#F3F8FD] p-4 text-lg leading-relaxed text-[#163049] placeholder:text-[#5B7189] focus:outline-2 focus:outline-[#2D6DAE]"
              />
            </>
          ) : null}
        </div>
        <Footer>
          {fixing ? (
            <Button
              disabled={!fixText.trim()}
              onClick={() => {
                const all = [...fixes, fixText.trim()];
                setFixes(all);
                setFixText("");
                void read(all);
              }}
            >
              Done, fix it
            </Button>
          ) : (
            <>
              <Button disabled={!points} onClick={() => void findClue(points ?? undefined)}>
                Yes, that’s me
              </Button>
              <Button
                kind="soft"
                disabled={!points}
                onClick={() => {
                  setFixText("");
                  setStep("fix");
                }}
              >
                Not quite
              </Button>
            </>
          )}
        </Footer>
      </Screen>
    );
  }

  if (step === "clue") {
    if (!clue) return null;
    return (
      <ClueScreen
        clue={clue}
        onChange={(next) => {
          setClue(next);
          setPicked(true);
        }}
        onBack={() => setStep("check")}
      >
        <p className="mb-1 text-center font-display text-xl font-semibold leading-snug text-[#163049]">
          This is just a first guess. Let’s check together if it’s right for you.
        </p>
        <Button onClick={() => void saveAndSignIn()}>Sign in with Google</Button>
        {error ? (
          <p role="alert" className="text-center text-sm font-medium text-[#163049]">
            {error}
          </p>
        ) : null}
      </ClueScreen>
    );
  }

  const q = INTAKE_QUESTIONS[step];
  const answer = answers[q.id] ?? "";
  const chosen = picks[q.id] ?? [];
  const text = answerText(chosen, answer);
  const last = step === INTAKE_QUESTIONS.length - 1;
  const inputId = `intake-${q.id}`;
  // Ora's reaction to the previous answer leads into this question, in the same heading.
  const before = step > 0 ? INTAKE_QUESTIONS[step - 1] : null;
  const previous = before ? comments[before.id] : undefined;
  const reaction =
    before && previous?.comment && previous.for === answerText(picks[before.id], answers[before.id]) ? previous.comment : "";

  const togglePick = (option: string) =>
    setPicks((all) => {
      const current = all[q.id] ?? [];
      return { ...all, [q.id]: current.includes(option) ? current.filter((o) => o !== option) : [...current, option] };
    });

  async function next() {
    if (last) return void read();
    setAdvancing(true);
    await Promise.race([requestComment(q, text), wait(6000)]);
    setAdvancing(false);
    setStep((s) => (typeof s === "number" ? s + 1 : s));
  }

  return (
    <Screen>
      <TopBar
        onBack={() => setStep(step === 0 ? "start" : step - 1)}
        progress={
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
        }
        label={`Question ${step + 1} of ${INTAKE_QUESTIONS.length}`}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <label htmlFor={inputId} className="mt-6 block font-display text-3xl font-semibold leading-tight text-[#163049]">
          {reaction ? `${reaction} ` : ""}
          {q.question}
        </label>
        <p className="mt-2.5 text-base leading-relaxed text-[#3E5873]">{q.hint}</p>
        <textarea
          id={inputId}
          key={q.id}
          value={answer}
          onChange={(event) => setAnswers((all) => ({ ...all, [q.id]: event.target.value }))}
          placeholder="Type your answer"
          rows={q.options ? 3 : 6}
          className="mt-5 w-full resize-none rounded-3xl bg-[#F3F8FD] p-4 text-lg leading-relaxed text-[#163049] placeholder:text-[#5B7189] focus:outline-2 focus:outline-[#2D6DAE]"
        />
        {q.options ? (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick picks">
            {q.options.map((option) => {
              const on = chosen.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={on}
                  onClick={() => togglePick(option)}
                  className={`min-h-11 rounded-full border-2 px-4 text-[15px] font-semibold text-[#163049] ${
                    on ? "border-[#2D6DAE] bg-[#EAF3FC]" : "border-transparent bg-[#F3F8FD] hover:bg-[#EAF3FC]"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      <Footer>
        <Button disabled={!text || advancing} onClick={() => void next()}>
          {advancing ? "…" : last ? "Done" : "Continue"}
        </Button>
      </Footer>
    </Screen>
  );
}

/** Swaps "Also possible" clue i with the main one, so they can look at it instead. */
function swapClue(clue: FirstClue, i: number): FirstClue | null {
  const other = clue.others?.[i];
  if (!other) return null;
  const others = [...(clue.others ?? [])];
  others[i] = { title: clue.title, why: clue.why, quote: clue.quote };
  return { title: other.title, why: other.why, quote: other.quote ?? "", others };
}

/** The clue card, with the footer given as children. */
function ClueScreen({
  clue,
  onChange,
  onBack,
  children,
}: {
  clue: FirstClue;
  onChange: (clue: FirstClue) => void;
  onBack?: () => void;
  children: ReactNode;
}) {
  return (
    <Screen>
      <TopBar onBack={onBack} progress={<Segments full={3} />} label="Your first clue" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <p className="mt-6 text-lg text-[#3E5873]">Thank you. Here’s what stands out to me.</p>
        <div className="mt-4 rounded-[1.75rem] bg-[#2D6DAE] p-6 text-white">
          <p className="flex items-center gap-1.5 text-[13px] font-bold tracking-wider text-[#D6E7F7]">
            <Lightbulb className="size-3.5" aria-hidden="true" />
            YOUR FIRST CLUE
          </p>
          <h1 className="mt-2 font-display text-[1.7rem] font-bold leading-tight">{clue.title}</h1>
          {clue.quote ? (
            <p className="mt-4 rounded-xl border-l-[3px] border-[#D6E7F7] bg-white/15 px-4 py-3 font-medium leading-relaxed">
              “{clue.quote}”
            </p>
          ) : null}
          <p className="mt-4 leading-relaxed">{clue.why}</p>
          {clue.others?.length ? (
            <div className="mt-5 border-t border-white/25 pt-4">
              <p className="text-[13px] font-bold tracking-wider text-[#D6E7F7]">ALSO POSSIBLE</p>
              {clue.others.map((other, i) => (
                <button
                  key={other.title}
                  type="button"
                  onClick={() => {
                    const next = swapClue(clue, i);
                    if (next) onChange(next);
                  }}
                  aria-label={`${other.title}. Look at this clue instead.`}
                  className="mt-2 flex min-h-12 w-full items-center gap-2.5 rounded-2xl bg-white/15 px-4 py-3 text-left font-semibold hover:bg-white/25"
                >
                  <span className="flex-1">{other.title}</span>
                  <ChevronRight className="size-4.5 shrink-0" aria-hidden="true" />
                </button>
              ))}
              <p className="mt-2.5 text-[13px] text-[#D6E7F7]">Tap one to look at it instead.</p>
            </div>
          ) : null}
        </div>
      </div>
      <Footer>{children}</Footer>
    </Screen>
  );
}

/**
 * Right after a guest signs in: their clue card again, now with the app's two answers. Either one
 * opens the chat, where their answers, clue and reply go to Ora as the first message.
 */
export function SignedInClue({ kept, onDone }: { kept: KeptIntake; onDone: (kept: KeptIntake) => void }) {
  const [clue, setClue] = useState(kept.clue);
  const [picked, setPicked] = useState(Boolean(kept.picked));
  if (!clue) return null;
  const reply = (text: string) => onDone({ ...kept, clue, picked, reply: text });
  return (
    <ClueScreen
      clue={clue}
      onChange={(next) => {
        setClue(next);
        setPicked(true);
      }}
    >
      <p className="mb-1 text-center text-lg font-semibold text-[#163049]">Does that sound right to you?</p>
      <Button onClick={() => reply("Yes, I think so. Let’s find what to do about it.")}>Yes, I think so</Button>
      <Button kind="soft" onClick={() => reply("Not quite, let’s talk about it.")}>
        Not quite, let’s talk
      </Button>
    </ClueScreen>
  );
}

function Screen({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex w-full max-w-lg min-h-0 flex-1 flex-col px-5 pb-6 sm:px-8">{children}</main>;
}

function Footer({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2.5 pt-4">{children}</div>;
}

function TopBar({ onBack, progress, label }: { onBack?: () => void; progress: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-3.5">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#EAF3FC] text-[#163049] hover:bg-[#D6E7F7]"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>
      ) : null}
      <div className="flex-1">
        {progress}
        <p className="mt-1.5 text-center text-sm text-[#5B7189]">{label}</p>
      </div>
    </div>
  );
}

function Segments({ full, half }: { full: number; half?: boolean }) {
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span key={i} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#D6E7F7]">
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-[#2D6DAE]"
            style={{ width: i < full ? "100%" : half && i === full ? "50%" : "0%" }}
          />
        </span>
      ))}
    </div>
  );
}

function Button({
  children,
  onClick,
  disabled,
  kind = "dark",
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  kind?: "dark" | "soft";
}) {
  const look =
    kind === "dark"
      ? "bg-[#163049] text-white hover:bg-[#0F2236]"
      : "bg-[#EAF3FC] text-[#163049] hover:bg-[#D6E7F7]";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`h-14 rounded-full text-lg font-semibold ${look} disabled:cursor-not-allowed disabled:bg-[#EAF3FC] disabled:text-[#8EA3B8]`}
    >
      {children}
    </button>
  );
}
