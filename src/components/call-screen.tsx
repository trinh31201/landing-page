import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  ConversationProvider,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { ArrowUp, ChevronDown, History, Mic, MicOff, Phone, Square, X } from "lucide-react";
import { LoginButton } from "@/components/login-button";
import { useSupabaseSession } from "@/lib/supabase";
import {
  loadMemory,
  NEW_VISITOR_VARIABLES,
  recordConversation,
  saveMemoryFromOra,
  type ConversationRow,
  type OraMemory,
  type OraVariables,
} from "@/lib/ora-memory";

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
      <LoginButton />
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

function FeedbackCard({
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
        <p className="mt-2 text-lg text-muted">I read every message myself, and it helps me shape Ora.</p>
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
        <button type="button" onClick={onDone} className="text-base text-muted underline underline-offset-4">
          Skip
        </button>
        <span className="text-sm text-muted sm:ml-auto">I read every message myself.</span>
      </div>
    </form>
  );
}

function Orb({ speaking, children }: { speaking?: boolean; children?: ReactNode }) {
  return (
    <div className="relative" style={{ width: "min(400px, 62vw)", height: "min(400px, 62vw)" }}>
      <div
        className="size-full rounded-full transition-transform duration-300 ease-out"
        style={{
          ...ORB_STYLE,
          transform: speaking ? "scale(1.06)" : "scale(1)",
          boxShadow: speaking
            ? "0 0 0 28px #F1F8FD, 0 0 0 56px #F7FBFE"
            : "0 0 0 28px #F1F8FD",
        }}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function PastConversation({ row }: { row: ConversationRow }) {
  const [open, setOpen] = useState(false);
  const ready = row.status === "done" || row.status === "failed";
  return (
    <li className="rounded-2xl border border-[#E6E6E6] p-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <span>
          <span className="block font-medium">{row.title || (row.mode === "call" ? "Call with Ora" : "Chat with Ora")}</span>
          <span className="block text-sm text-[#7A857F]">
            {formatDate(row.started_at)} · {row.mode === "call" ? "Call" : "Chat"}
            {ready ? "" : " · Ora is still reviewing this one"}
          </span>
        </span>
        <ChevronDown
          className={`mt-1 size-5 flex-none text-[#7A857F] transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {row.summary ? <p className="mt-2 text-sm leading-relaxed text-ink">{row.summary}</p> : null}
      {open ? (
        <div className="mt-3 flex flex-col gap-3 border-t border-[#E6E6E6] pt-3">
          {row.transcript.length === 0 ? (
            <p className="text-sm text-[#7A857F]">The transcript will appear here in a minute.</p>
          ) : (
            row.transcript.map((line, index) => (
              <p key={index} className={`text-sm leading-relaxed ${line.from === "user" ? "self-end rounded-2xl bg-[#F3F3F3] px-3 py-2" : ""}`}>
                {line.from === "ora" ? <span className="font-medium">Ora: </span> : null}
                {line.text}
              </p>
            ))
          )}
        </div>
      ) : null}
    </li>
  );
}

function HistoryPanel({ conversations, onClose }: { conversations: ConversationRow[]; onClose: () => void }) {
  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/20" onClick={onClose}>
      <section
        role="dialog"
        aria-label="Your conversations with Ora"
        className="flex h-full w-full max-w-md flex-col bg-white text-ink shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E6E6] px-5 py-4">
          <h2 className="font-display text-xl font-semibold">Your conversations</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-10 items-center justify-center rounded-full hover:bg-[#F3F3F3]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <ul className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
          {conversations.map((row) => (
            <PastConversation key={row.conversation_id} row={row} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function StartView({
  onCall,
  onChat,
  error,
  memory,
}: {
  onCall: () => void;
  onChat: (text: string) => void;
  error: string | null;
  memory: OraMemory | null;
}) {
  const [showHistory, setShowHistory] = useState(false);
  const count = memory?.conversations.length ?? 0;
  const name = memory && memory.variables.user_name !== NEW_VISITOR_VARIABLES.user_name ? memory.variables.user_name : null;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-6 sm:px-8">
      {count > 0 ? (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <p className="text-lg text-[#7A857F]">Welcome back{name ? `, ${name}` : ""}. Ora remembers your last talk.</p>
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E6E6E6] px-4 text-sm font-medium text-ink hover:bg-[#F3F3F3]"
          >
            <History className="size-4" aria-hidden="true" />
            Past conversations ({count})
          </button>
        </div>
      ) : null}
      {showHistory && memory ? (
        <HistoryPanel conversations={memory.conversations} onClose={() => setShowHistory(false)} />
      ) : null}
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
      <SmallPrint />
    </main>
  );
}

function OraAvatar() {
  return <span className="mt-1 size-9 flex-none rounded-full" style={ORB_STYLE} aria-hidden="true" />;
}

function ConversationView({
  mode,
  variables,
  initialText,
  messages,
  addMessage,
  onEnded,
  onRestart,
  setError,
}: {
  mode: "chat" | "call";
  variables: OraVariables;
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

  // Start the session once. It starts on the next tick, so React's development double-mount
  // (which makes ConversationProvider end any pending session) cancels the timer instead.
  useEffect(() => {
    if (started.current) return;
    const timer = window.setTimeout(() => {
      started.current = true;
      (async () => {
        try {
          await startSession({ agentId: AGENT_ID, dynamicVariables: variables });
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
    // Start once with the memory we had when the conversation began.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        {isMuted ? <MicOff className="size-6" aria-hidden="true" /> : <Mic className="size-6" aria-hidden="true" />}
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
              boxShadow: isSpeaking ? "0 0 0 14px #F1F8FD, 0 0 0 28px #F7FBFE" : "0 0 0 10px #F1F8FD",
            }}
            aria-hidden="true"
          />
        </div>
      ) : null}
      <div className="mt-8 flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto pb-6" aria-live="polite">
        {messages.map((message) =>
          message.from === "user" ? (
            <div key={message.id} className="max-w-[85%] self-end rounded-[1.75rem] bg-[#F3F3F3] px-5 py-3 text-lg">
              {message.text}
            </div>
          ) : (
            <div key={message.id} className="flex items-start gap-4">
              <OraAvatar />
              <p className="max-w-[44rem] text-xl leading-relaxed">{message.text}</p>
            </div>
          ),
        )}
        <div ref={bottomRef} />
      </div>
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
      <p className="mt-4 text-center text-sm text-muted">Ora can make mistakes. Always double-check info.</p>
    </main>
  );
}

function Stage() {
  const [mode, setMode] = useState<Mode>("idle");
  const [initialText, setInitialText] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [runId, setRunId] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const lastTyped = useRef<string | null>(null);
  const modeRef = useRef<Mode>("idle");
  modeRef.current = mode;

  // Signed-in visitors: Ora's memory of them, and their saved conversations.
  const { session } = useSupabaseSession();
  const userId = session?.user.id ?? null;
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = session?.access_token ?? null;
  const [memory, setMemory] = useState<OraMemory | null>(null);
  const refreshTimers = useRef<number[]>([]);

  const refreshMemory = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) {
      setMemory(null);
      return;
    }
    try {
      setMemory(await loadMemory({ data: { token } }));
    } catch {
      // Keep what we have; the conversation works without memory.
    }
  }, []);

  useEffect(() => {
    if (userId) void refreshMemory();
    else setMemory(null);
  }, [userId, refreshMemory]);

  useEffect(() => () => refreshTimers.current.forEach((id) => window.clearTimeout(id)), []);

  const conversationIdRef = useRef<string | null>(null);

  function handleConnect({ conversationId }: { conversationId: string }) {
    conversationIdRef.current = conversationId;
    const token = tokenRef.current;
    const current = modeRef.current;
    if (!token || current === "idle") return;
    recordConversation({ data: { token, conversationId, mode: current } }).catch(() => {});
  }

  // Ora's update_memory client tool: it sends the full merged profile and analysis.
  async function handleUpdateMemory(params: { user_profile?: unknown; analysis?: unknown }) {
    const token = tokenRef.current;
    const conversationId = conversationIdRef.current;
    const current = modeRef.current;
    const { user_profile, analysis } = params ?? {};
    if (!token || !conversationId || current === "idle") return "Not saved: the person isn't logged in.";
    if (typeof user_profile !== "string" || typeof analysis !== "string") return "Not saved: missing fields.";
    try {
      await saveMemoryFromOra({ data: { token, conversationId, mode: current, user_profile, analysis } });
      return "Saved.";
    } catch {
      return "Not saved.";
    }
  }

  // ElevenLabs writes the summary and analysis a little after the conversation ends.
  function handleDisconnect() {
    if (!tokenRef.current) return;
    refreshTimers.current.forEach((id) => window.clearTimeout(id));
    refreshTimers.current = [8000, 25000, 60000].map((delay) => window.setTimeout(() => void refreshMemory(), delay));
  }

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
      onMessage={handleIncoming}
      onConnect={handleConnect}
      clientTools={{ update_memory: handleUpdateMemory }}
      onDisconnect={handleDisconnect}
      onError={() => setError("Something went wrong. Please try again.")}
    >
      {mode === "idle" ? (
        <StartView
          onCall={() => begin("call", null)}
          onChat={(text) => begin("chat", text)}
          error={error}
          memory={memory}
        />
      ) : (
        <ConversationView
          mode={mode}
          variables={memory?.variables ?? NEW_VISITOR_VARIABLES}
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

export default function CallScreen() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-ink">
      <TopBar />
      <Stage />
    </div>
  );
}
