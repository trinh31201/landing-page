import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ArrowUp } from "lucide-react";
import { useLang } from "@/lib/i18n";

// A dev copy of the agent can be used locally via VITE_ORA_AGENT_ID.
export const AGENT_ID =
  (import.meta.env.VITE_ORA_AGENT_ID as string | undefined) || "agent_0801m8jr36r3eywrvkmy8grnsg6a";
// Formspree form (public). Feedback arrives in the same inbox as signups.
export const FEEDBACK_ENDPOINT =
  (import.meta.env.VITE_SIGNUP_ENDPOINT as string | undefined) || "https://formspree.io/f/mgakdpoe";

export const ORB_STYLE = {
  background: "radial-gradient(circle at 35% 30%, #F4FAFE 0, #CFE6F7 45%, #A8D4F0 100%)",
};

/** The rounded message box. `left` and `right` hold the mode-specific buttons. */
export function Composer({
  onSend,
  disabled,
  outlined,
  left,
  right,
  placeholder,
}: {
  onSend: (text: string) => void;
  disabled?: boolean;
  outlined: boolean;
  left?: ReactNode;
  right?: ReactNode;
  placeholder: string;
}) {
  const lang = useLang();
  const [text, setText] = useState("");

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const value = text.trim();
    if (!value || disabled) return;
    onSend(value);
    setText("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  const ready = text.trim().length > 0 && !disabled;

  return (
    <form
      onSubmit={submit}
      className={`w-full rounded-[2rem] bg-white px-5 pb-4 pt-5 shadow-[0_8px_24px_rgba(38,48,43,0.08)] sm:px-7 ${
        outlined ? "border-2 border-ink" : "border border-[#E6E6E6]"
      }`}
    >
      <label htmlFor="talk-message" className="sr-only">
        Message to Ora
      </label>
      <textarea
        id="talk-message"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        rows={2}
        disabled={disabled}
        placeholder={placeholder}
        className="block w-full resize-none bg-transparent text-lg text-ink outline-none placeholder:text-[#8A948E]"
      />
      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-4">{left}</div>
        <div className="flex items-center gap-3">
          {right}
          <button
            type="submit"
            disabled={!ready}
            aria-label={lang === "ja" ? "メッセージを送信" : "Send message"}
            className={`flex size-12 items-center justify-center rounded-full text-white transition-colors ${
              ready ? "bg-ink" : "bg-[#B5BBB8]"
            }`}
          >
            <ArrowUp className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </form>
  );
}

export function FeedbackCard({
  mode,
  seconds,
  onDone,
}: {
  mode: "chat" | "call";
  seconds: number;
  onDone: () => void;
}) {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!message.trim() || state === "sending") return;
    setState("sending");
    try {
      const response = await fetch(FEEDBACK_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: "Ora feedback",
          type: "feedback",
          feedback: message.trim(),
          ...(email.trim() ? { email: email.trim() } : {}),
          conversation: mode,
          call_seconds: mode === "call" ? seconds : undefined,
        }),
      });
      setState(response.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <section className="mt-4 rounded-[1.75rem] border border-[#E6E6E6] bg-white p-6 text-center shadow-[0_8px_24px_rgba(38,48,43,0.08)] sm:p-8">
        <h2 className="font-display text-2xl font-bold text-ink">Thank you!</h2>
        <p className="mt-2 text-lg text-muted">
          I read every message myself, and it helps me shape Ora.
        </p>
        <button
          type="button"
          onClick={onDone}
          className="btn-action mt-5 inline-flex h-12 items-center rounded-xl px-6 text-base font-medium"
        >
          Start a new conversation
        </button>
      </section>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 rounded-[1.75rem] border border-[#E6E6E6] bg-white p-6 shadow-[0_8px_24px_rgba(38,48,43,0.08)] sm:p-8"
    >
      <h2 className="font-display text-2xl font-bold text-ink">Thank you for talking with Ora.</h2>
      <label htmlFor="feedback-message" className="mt-2 block text-lg text-muted">
        What do you want Ora to do better?
      </label>
      <textarea
        id="feedback-message"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        rows={3}
        placeholder="What felt off, what was missing, or what would help you more"
        className="mt-4 block w-full resize-none rounded-2xl border border-[#E6E6E6] px-5 py-4 text-lg text-ink outline-none placeholder:text-[#8A948E] focus:border-ink"
      />
      <label htmlFor="feedback-email" className="sr-only">
        Email (optional)
      </label>
      <input
        id="feedback-email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="email"
        placeholder="Your email, if you’d like me to reply (optional)"
        className="mt-3 block h-13 w-full rounded-2xl border border-[#E6E6E6] px-5 text-lg text-ink outline-none placeholder:text-[#8A948E] focus:border-ink"
      />
      {state === "error" ? (
        <p role="alert" className="mt-3 text-sm font-medium text-ink">
          That didn’t send. Please try again, or email trinh@oracompanion.com.
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={!message.trim() || state === "sending"}
          className="h-12 rounded-full bg-ink px-8 text-base font-semibold text-white disabled:bg-[#B5BBB8]"
        >
          {state === "sending" ? "Sending…" : "Send feedback"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="text-base text-muted underline underline-offset-4"
        >
          Skip
        </button>
        <span className="text-sm text-muted sm:ml-auto">I read every message myself.</span>
      </div>
    </form>
  );
}

export function Orb({ speaking, children }: { speaking?: boolean; children?: ReactNode }) {
  return (
    <div className="relative" style={{ width: "min(400px, 62vw)", height: "min(400px, 62vw)" }}>
      <div
        className="size-full rounded-full transition-transform duration-300 ease-out"
        style={{
          ...ORB_STYLE,
          transform: speaking ? "scale(1.06)" : "scale(1)",
          boxShadow: speaking ? "0 0 0 28px #F1F8FD, 0 0 0 56px #F7FBFE" : "0 0 0 28px #F1F8FD",
        }}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

export function OraAvatar() {
  return (
    <span className="mt-1 size-9 flex-none rounded-full" style={ORB_STYLE} aria-hidden="true" />
  );
}
