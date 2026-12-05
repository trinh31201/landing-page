import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  ConversationProvider,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { ArrowUp, Mic, MicOff, Phone, Square } from "lucide-react";
import { AuthControls } from "@/components/auth-controls";

const AGENT_ID = "agent_0801m8jr36r3eywrvkmy8grnsg6a";
// Formspree form (public). Feedback arrives in the same inbox as signups.
const FEEDBACK_ENDPOINT =
  (import.meta.env.VITE_SIGNUP_ENDPOINT as string | undefined) || "https://formspree.io/f/mgakdpoe";

type Mode = "idle" | "chat" | "call";
type ChatMessage = { id: number; from: "ora" | "user"; text: string };

const ORB_STYLE = {
  background: "radial-gradient(circle at 35% 30%, #F4FAFE 0, #CFE6F7 45%, #A8D4F0 100%)",
};

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")} : ${String(s).padStart(2, "0")}`;
}

function TopBar() {
  return (
    <header className="relative flex h-16 items-center justify-between px-5 sm:px-8">
      <a href="/" className="inline-flex items-center gap-2 rounded-xl" aria-label="Ora, home">
        <img src="/ora-logo.png" alt="" width={32} height={32} className="size-8 object-contain" />
        <span className="font-display text-lg font-semibold tracking-tight text-ink">Ora</span>
      </a>
      <AuthControls />
    </header>
  );
}

function SmallPrint() {
  return (
    <p className="mt-4 text-center text-sm leading-relaxed text-muted">
      By using our services, you agree to Ora’s{" "}
      <a href="/terms" className="underline underline-offset-4">
        Terms of Use
      </a>{" "}
      and{" "}
      <a href="/privacy" className="underline underline-offset-4">
        Privacy Policy
      </a>
      .
    </p>
  );
}

/** The rounded message box. `left` and `right` hold the mode-specific buttons. */
function Composer({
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
            aria-label="Send message"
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
