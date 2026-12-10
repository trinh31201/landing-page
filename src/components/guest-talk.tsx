import { useEffect, useRef, useState } from "react";
import {
  ConversationProvider,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { Mic, MicOff, Phone, Square } from "lucide-react";
import { GuestIntake } from "@/components/guest-intake";
import { INTAKE_MESSAGE_START, isIntakeReply, keepForSignIn } from "@/lib/intake";
import { getSupabase } from "@/lib/supabase";
import { NEW_VISITOR_VARIABLES } from "@/lib/ora-memory";
import {
  AGENT_ID,
  Composer,
  FeedbackCard,
  ORB_STYLE,
  OraAvatar,
  Orb,
} from "@/components/talk-parts";

// Ora's prompt and first message read these; visitors who aren't logged in have no memory.
const GUEST_VARIABLES = { ...NEW_VISITOR_VARIABLES, recent_messages: "None." };

type Mode = "intake" | "idle" | "chat" | "call";
type ChatMessage = { id: number; from: "ora" | "user"; text: string };

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")} : ${String(s).padStart(2, "0")}`;
}

function StartView({
  onCall,
  onChat,
  error,
}: {
  onCall: () => void;
  onChat: (text: string) => void;
  error: string | null;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-6 sm:px-8">
      <div className="flex flex-1 items-center justify-center py-8">
        <Orb>
          <button
            type="button"
            onClick={onCall}
            aria-label="Start a call with Ora"
            className="absolute bottom-[-44px] left-1/2 flex size-24 -translate-x-1/2 items-center justify-center rounded-full bg-[#3F6B95] text-white shadow-[0_0_0_8px_#fff] transition-colors hover:bg-[#345b82] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest sm:size-28"
          >
            <Phone className="size-9 fill-current sm:size-11" aria-hidden="true" />
          </button>
        </Orb>
      </div>
      {error ? (
        <p role="alert" className="mb-3 text-center text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}
      <Composer onSend={onChat} outlined placeholder="Send a message to start a chat" />
    </main>
  );
}

function ConversationView({
  mode,
  initialText,
  messages,
  addMessage,
  onEnded,
  onRestart,
  setError,
}: {
  mode: "chat" | "call";
  initialText: string | null;
  messages: ChatMessage[];
  addMessage: (from: "ora" | "user", text: string) => void;
  onEnded: () => void;
  onRestart: () => void;
  setError: (message: string | null) => void;
}) {
  const { status } = useConversationStatus();
  const { startSession, endSession, sendUserMessage } = useConversationControls();
  const { isMuted, setMuted } = useConversationInput();
  const { isSpeaking } = useConversationMode();
  const [seconds, setSeconds] = useState(0);
  const [ended, setEnded] = useState(false);
  const started = useRef(false);
  const wasConnected = useRef(false);
  const sentInitial = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const connected = status === "connected";

  // Start the session once.
  useEffect(() => {
    if (started.current) return;
    // Next tick, so React's development double-mount cancels the timer, not a live session.
    const timer = window.setTimeout(() => {
      started.current = true;
      (async () => {
        try {
          await startSession({ agentId: AGENT_ID, dynamicVariables: GUEST_VARIABLES });
        } catch {
          setError(
            mode === "call"
              ? "We couldn’t start the call. Please allow microphone access in your browser and try again."
              : "We couldn’t start the chat. Please try again.",
          );
          onEnded();
        }
      })();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [mode, onEnded, setError, startSession]);

  // The first typed message goes out as soon as the chat connects.
  useEffect(() => {
    if (connected && initialText && !sentInitial.current) {
      sentInitial.current = true;
      sendUserMessage(initialText);
    }
  }, [connected, initialText, sendUserMessage]);

  // Count the call time while connected.
  useEffect(() => {
    if (!connected) return;
    wasConnected.current = true;
    if (mode !== "call") return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [connected, mode]);

  // The conversation stays on screen after it ends.
  useEffect(() => {
    if (status === "disconnected" && wasConnected.current) setEnded(true);
  }, [status]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  function handleSend(text: string) {
    addMessage("user", text);
    sendUserMessage(text);
  }

  // After Ora answers the welcome questions: quick Yes / Not quite, and an offer to save by signing in.
  const showCheck = !ended && connected && isIntakeReply(messages);
  const intakeIndex = messages.findIndex((m) => m.from === "user" && m.text.startsWith(INTAKE_MESSAGE_START));
  const answeredIntake = intakeIndex >= 0 && messages.slice(intakeIndex + 1).some((m) => m.from === "ora");

  const label =
    mode === "call"
      ? ended
        ? "Call ended"
        : connected
          ? `Call started · ${formatTime(seconds)}`
          : "Connecting…"
      : ended
        ? "Chat ended"
        : connected
          ? "Chat started"
          : "Connecting…";

  const stopButton =
    mode === "call" ? (
      <button
        type="button"
        onClick={() => endSession()}
        aria-label="End call"
        className="flex size-12 items-center justify-center rounded-full bg-[#E0504B] text-white hover:bg-[#c9433e]"
      >
        <Phone className="size-5 rotate-[135deg] fill-current" aria-hidden="true" />
      </button>
    ) : (
      <button
        type="button"
        onClick={() => endSession()}
        aria-label="End chat"
        className="flex size-12 items-center justify-center rounded-full border border-[#E6E6E6] bg-white text-ink hover:bg-[#F3F3F3]"
      >
        <Square className="size-4" aria-hidden="true" />
      </button>
    );

  const muteButton =
    mode === "call" ? (
      <button
        type="button"
        onClick={() => setMuted(!isMuted)}
        aria-label={isMuted ? "Unmute" : "Mute"}
        aria-pressed={isMuted}
        className="flex size-10 items-center justify-center rounded-full text-ink hover:bg-[#F3F3F3]"
      >
        {isMuted ? (
          <MicOff className="size-6" aria-hidden="true" />
        ) : (
          <Mic className="size-6" aria-hidden="true" />
        )}
      </button>
    ) : null;

  return (
    <main className="mx-auto flex w-full max-w-3xl min-h-0 flex-1 flex-col px-5 pb-6 sm:px-8">
      <p className="mt-2 text-center text-lg text-[#7A857F]" role="status">
        {label}
      </p>
      {mode === "call" && !ended ? (
        <div className="mt-6 flex justify-center">
          <div
            className="size-24 rounded-full transition-transform duration-300 ease-out"
            style={{
              ...ORB_STYLE,
              transform: isSpeaking ? "scale(1.12)" : "scale(1)",
              boxShadow: isSpeaking
                ? "0 0 0 14px #F1F8FD, 0 0 0 28px #F7FBFE"
                : "0 0 0 10px #F1F8FD",
            }}
            aria-hidden="true"
          />
        </div>
      ) : null}
      <div
        className="mt-8 flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto pb-6"
        aria-live="polite"
      >
        {messages.map((message) =>
          message.from === "user" ? (
            <div
              key={message.id}
              className="max-w-[85%] self-end whitespace-pre-line rounded-[1.75rem] bg-[#F3F3F3] px-5 py-3 text-lg"
            >
              {message.text}
            </div>
          ) : (
            <div key={message.id} className="flex items-start gap-4">
              <OraAvatar />
              <p className="max-w-[44rem] text-xl leading-relaxed">{message.text}</p>
            </div>
          ),
        )}
        {answeredIntake ? <SaveClueCard /> : null}
        <div ref={bottomRef} />
      </div>
      {showCheck ? (
        <div className="mb-3 flex flex-wrap gap-2.5">
          {["Yes, that’s right", "Not quite"].map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => handleSend(text)}
              className="min-h-11 rounded-full bg-[#EAF3FC] px-5 text-base font-semibold text-[#163049] hover:bg-[#D6E7F7]"
            >
              {text}
            </button>
          ))}
        </div>
      ) : null}
      {ended ? (
        <FeedbackCard mode={mode} seconds={seconds} onDone={onRestart} />
      ) : (
        <Composer
          onSend={handleSend}
          disabled={!connected}
          outlined={mode === "chat"}
          left={muteButton}
          right={stopButton}
          placeholder="Send a message"
        />
      )}
      <p className="mt-4 text-center text-sm text-muted">
        Ora can make mistakes. Always double-check info.
      </p>
    </main>
  );
}

/** Offer to keep the answers and clue: signing in moves them into a new account. */
function SaveClueCard() {
  const [error, setError] = useState<string | null>(null);
  const supabase = getSupabase();
  if (!supabase) return null;

  async function signIn() {
    setError(null);
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href.split("#")[0] },
    });
    if (error) setError("Google sign-in didn’t start. Please try again.");
  }

  return (
    <div className="rounded-3xl bg-[#F3F8FD] p-5">
      <p className="font-display text-xl font-semibold text-[#163049]">Save your clue</p>
      <p className="mt-1.5 leading-relaxed text-[#3E5873]">
        Sign in, and Ora will keep your answers and remember you next time. Without signing in, this chat is gone
        when you leave.
      </p>
      <button
        type="button"
        onClick={signIn}
        className="mt-4 inline-flex min-h-12 items-center rounded-full bg-[#163049] px-6 font-semibold text-white hover:bg-[#0F2236]"
      >
        Sign in with Google
      </button>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** The original Talk page, for visitors who aren't logged in. */
export function GuestStage() {
  // New visitors start with the welcome questions; "I'd rather just talk" goes to the usual start.
  const [mode, setMode] = useState<Mode>("intake");
  const [initialText, setInitialText] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [runId, setRunId] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const lastTyped = useRef<string | null>(null);
  const modeRef = useRef<Mode>("idle");
  modeRef.current = mode;

  function addMessage(from: "ora" | "user", text: string) {
    if (from === "user") lastTyped.current = text;
    setMessages((current) => [...current, { id: nextId.current++, from, text }]);
  }

  // Messages from the agent, and spoken words during a call.
  function handleIncoming(payload: unknown) {
    const data = payload as { source?: string; role?: string; message?: string } | null;
    const text = typeof data?.message === "string" ? data.message.trim() : "";
    if (!text) return;
    const role = data?.source ?? data?.role;
    if (role === "user") {
      // Typed messages are added when they are sent, so skip an echo of the same text.
      if (modeRef.current !== "call" || lastTyped.current === text) {
        lastTyped.current = null;
        return;
      }
      addMessage("user", text);
      return;
    }
    addMessage("ora", text);
  }

  function begin(next: "chat" | "call", text: string | null) {
    setError(null);
    setMessages(text ? [{ id: nextId.current++, from: "user", text }] : []);
    lastTyped.current = text;
    setInitialText(text);
    setMode(next);
    setRunId((id) => id + 1);
  }

  function restart() {
    setMessages([]);
    setInitialText(null);
    setMode("idle");
    setRunId((id) => id + 1);
  }

  return (
    <ConversationProvider
      key={runId}
      textOnly={mode === "chat"}
      // Guests have no memory, but Ora may still try to save (for example after the welcome answers).
      // Without a handler the SDK errors and the chat drops, so answer it instead.
      clientTools={{ update_memory: () => "Not saved: this visitor isn't signed in. Don't try to save again in this conversation." }}
      onMessage={handleIncoming}
      onError={() => setError("Something went wrong. Please try again.")}
    >
      {mode === "intake" ? (
        <GuestIntake
          onDone={(message) => {
            if (!message) return setMode("idle");
            keepForSignIn(message);
            begin("chat", message);
          }}
          onSkip={() => setMode("idle")}
        />
      ) : mode === "idle" ? (
        <StartView
          onCall={() => begin("call", null)}
          onChat={(text) => begin("chat", text)}
          error={error}
        />
      ) : (
        <ConversationView
          mode={mode}
          initialText={initialText}
          messages={messages}
          addMessage={addMessage}
          onEnded={restart}
          onRestart={restart}
          setError={setError}
        />
      )}
    </ConversationProvider>
  );
}
