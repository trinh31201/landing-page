import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  ConversationProvider,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { ArrowUp, MessageSquare, Mic, MicOff, Phone } from "lucide-react";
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

// A dev copy of the agent can be used locally via VITE_ORA_AGENT_ID.
const AGENT_ID = (import.meta.env.VITE_ORA_AGENT_ID as string | undefined) || "agent_0801m8jr36r3eywrvkmy8grnsg6a";
// Formspree form (public). Feedback arrives in the same inbox as signups.
const FEEDBACK_ENDPOINT =
  (import.meta.env.VITE_SIGNUP_ENDPOINT as string | undefined) || "https://formspree.io/f/mgakdpoe";

type Mode = "chat" | "call";
type ChatMessage = { id: number; from: "ora" | "user"; text: string };
type ThreadItem =
  | { kind: "divider"; key: string; label: string }
  | { kind: "message"; key: string; from: "ora" | "user"; text: string };

const ORB_STYLE = {
  background: "radial-gradient(circle at 35% 30%, #F4FAFE 0, #CFE6F7 45%, #A8D4F0 100%)",
};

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
          Back to the conversation
        </button>
      </section>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 rounded-[1.75rem] border border-[#E6E6E6] bg-white p-6 shadow-[0_8px_24px_rgba(38,48,43,0.08)] sm:p-8"
    >
      <h2 className="font-display text-2xl font-bold text-ink">Help shape Ora</h2>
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
          Close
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

function OraAvatar() {
  return <span className="mt-1 size-9 flex-none rounded-full" style={ORB_STYLE} aria-hidden="true" />;
}

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

/** Past conversations (oldest first) followed by this visit's messages, as one thread. */
function buildThread(history: ConversationRow[], hidden: Set<string>, live: ChatMessage[]): ThreadItem[] {
  const items: ThreadItem[] = [];
  const past = history
    .filter((row) => !hidden.has(row.conversation_id) && row.transcript.length > 0)
    .sort((a, b) => a.started_at.localeCompare(b.started_at));
  for (const row of past) {
    items.push({
      kind: "divider",
      key: `d-${row.conversation_id}`,
      label: `${formatDay(row.started_at)} · ${row.mode === "call" ? "Talk" : "Chat"}`,
    });
    row.transcript.forEach((line, index) =>
      items.push({ kind: "message", key: `${row.conversation_id}-${index}`, from: line.from, text: line.text }),
    );
  }
  if (live.length > 0) {
    if (past.length > 0) items.push({ kind: "divider", key: "d-now", label: "Today" });
    for (const message of live) items.push({ kind: "message", key: `live-${message.id}`, from: message.from, text: message.text });
  }
  return items;
}

/** The end of the thread as plain text, so a new session can carry on where the last one stopped. */
function recentMessages(items: ThreadItem[]) {
  const lines = items
    .filter((item): item is Extract<ThreadItem, { kind: "message" }> => item.kind === "message")
    .slice(-30)
    .map((item) => `${item.from === "user" ? "Person" : "Ora"}: ${item.text}`);
  let text = lines.join("\n");
  if (text.length > 6000) text = text.slice(text.length - 6000);
  return text || "None.";
}

function Thread({
  items,
  mode,
  setMode,
  variables,
  addMessage,
  sessionKindRef,
  error,
  setError,
  loggedIn,
}: {
  items: ThreadItem[];
  mode: Mode;
  setMode: (mode: Mode) => void;
  variables: OraVariables;
  addMessage: (from: "ora" | "user", text: string) => void;
  sessionKindRef: { current: Mode | null };
  error: string | null;
  setError: (message: string | null) => void;
  loggedIn: boolean;
}) {
  const { status } = useConversationStatus();
  const { startSession, endSession, sendUserMessage } = useConversationControls();
  const { isMuted, setMuted } = useConversationInput();
  const { isSpeaking } = useConversationMode();
  const [showFeedback, setShowFeedback] = useState(false);
  const pendingText = useRef<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const connected = status === "connected";
  const idle = status === "disconnected";
  const continuing = items.length > 0;

  // Start a session of the given kind, carrying the thread so far.
  const start = useCallback(
    (kind: Mode) => {
      setError(null);
      sessionKindRef.current = kind;
      const greeting =
        kind === "chat" ? "" : continuing ? "I'm here. Go ahead whenever you're ready." : variables.greeting;
      try {
        startSession({
          agentId: AGENT_ID,
          textOnly: kind === "chat",
          dynamicVariables: { ...variables, greeting, recent_messages: recentMessages(items) },
        });
      } catch {
        sessionKindRef.current = null;
        setError(
          kind === "call"
            ? "We couldn’t start talking. Please allow microphone access in your browser and try again."
            : "We couldn’t reach Ora. Please try again.",
        );
        if (kind === "call") setMode("chat");
      }
    },
    [continuing, items, sessionKindRef, setError, setMode, startSession, variables],
  );

  // Talk mode: once any chat session has closed, open a voice session. It starts on the next
  // tick, so React's development double-mount cancels the timer instead of a live session.
  useEffect(() => {
    if (mode !== "call" || !idle) return;
    const timer = window.setTimeout(() => start("call"), 0);
    return () => window.clearTimeout(timer);
  }, [mode, idle, start]);

  // A message typed while no session was open goes out as soon as one connects.
  useEffect(() => {
    if (!connected) return;
    for (const text of pendingText.current) sendUserMessage(text);
    pendingText.current = [];
  }, [connected, sendUserMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [items.length]);

  function send(text: string) {
    addMessage("user", text);
    if (connected) {
      sendUserMessage(text);
      return;
    }
    pendingText.current.push(text);
    if (idle) start("chat");
  }

  function talk() {
    setMode("call");
    if (!idle) endSession(); // close the chat session; the effect above opens the voice one
  }

  function switchToChat() {
    setMode("chat");
    endSession();
  }

  const inCall = mode === "call";
  const callLabel = connected ? (isSpeaking ? "Ora is speaking" : "Listening…") : "Connecting…";

  const left = inCall ? (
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

  const right = inCall ? (
    <button
      type="button"
      onClick={switchToChat}
      className="inline-flex h-12 items-center gap-2 rounded-full border border-[#E6E6E6] bg-white px-4 text-sm font-medium text-ink hover:bg-[#F3F3F3]"
    >
      <MessageSquare className="size-4" aria-hidden="true" />
      Switch to chat
    </button>
  ) : (
    <button
      type="button"
      onClick={talk}
      aria-label="Talk to Ora with your voice"
      className="flex size-12 items-center justify-center rounded-full bg-[#3F6B95] text-white hover:bg-[#345b82]"
    >
      <Phone className="size-5 fill-current" aria-hidden="true" />
    </button>
  );

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-5 pb-6 sm:px-8">
      {items.length === 0 && !inCall ? (
        <div className="flex flex-1 items-center justify-center py-8">
          <Orb>
            <button
              type="button"
              onClick={talk}
              aria-label="Talk to Ora with your voice"
              className="absolute bottom-[-44px] left-1/2 flex size-24 -translate-x-1/2 items-center justify-center rounded-full bg-[#3F6B95] text-white shadow-[0_0_0_8px_#fff] transition-colors hover:bg-[#345b82] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest sm:size-28"
            >
              <Phone className="size-9 fill-current sm:size-11" aria-hidden="true" />
            </button>
          </Orb>
        </div>
      ) : (
        <div className="mt-2 flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto pb-6" aria-live="polite">
          {items.map((item) =>
            item.kind === "divider" ? (
              <div key={item.key} className="flex items-center gap-3 text-sm text-[#7A857F]">
                <span className="h-px flex-1 bg-[#E6E6E6]" />
                {item.label}
                <span className="h-px flex-1 bg-[#E6E6E6]" />
              </div>
            ) : item.from === "user" ? (
              <div key={item.key} className="max-w-[85%] self-end rounded-[1.75rem] bg-[#F3F3F3] px-5 py-3 text-lg">
                {item.text}
              </div>
            ) : (
              <div key={item.key} className="flex items-start gap-4">
                <OraAvatar />
                <p className="max-w-[44rem] whitespace-pre-line text-xl leading-relaxed">{item.text}</p>
              </div>
            ),
          )}
          {status === "connecting" && !inCall ? <p className="text-[#7A857F]">Ora is reading…</p> : null}
          <div ref={bottomRef} />
        </div>
      )}

      {inCall ? (
        <div className="mb-4 flex items-center justify-center gap-4" role="status">
          <span
            className="size-14 rounded-full transition-transform duration-300 ease-out"
            style={{
              ...ORB_STYLE,
              transform: isSpeaking ? "scale(1.12)" : "scale(1)",
              boxShadow: isSpeaking ? "0 0 0 10px #F1F8FD, 0 0 0 20px #F7FBFE" : "0 0 0 8px #F1F8FD",
            }}
            aria-hidden="true"
          />
          <span className="text-lg text-[#7A857F]">{callLabel}</span>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mb-3 text-center text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}

      {showFeedback && !loggedIn ? (
        <FeedbackCard mode={mode} seconds={0} onDone={() => setShowFeedback(false)} />
      ) : (
        <Composer
          onSend={send}
          outlined={!inCall}
          left={left}
          right={right}
          placeholder={continuing ? "Message Ora" : "Send a message to start a chat"}
        />
      )}
      <p className="mt-4 text-center text-sm text-muted">
        Ora can make mistakes. Always double-check info.
        {loggedIn ? null : (
          <>
            {" · "}
            <button type="button" onClick={() => setShowFeedback(true)} className="underline underline-offset-4">
              Share feedback
            </button>
          </>
        )}
      </p>
      {!continuing ? <SmallPrint /> : null}
    </main>
  );
}

function Stage() {
  const [mode, setMode] = useState<Mode>("chat");
  const [live, setLive] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const lastTyped = useRef<string | null>(null);
  const modeRef = useRef<Mode>("chat");
  modeRef.current = mode;
  /** Kind of the session that's open (or opening), so an ended voice session drops back to chat. */
  const sessionKindRef = useRef<Mode | null>(null);
  /** Conversations from this visit: shown from `live`, so hidden from the saved history. */
  const [visitIds, setVisitIds] = useState<Set<string>>(() => new Set());

  // Signed-in visitors: their saved conversations and Ora's memory of them.
  const { session } = useSupabaseSession();
  const userId = session?.user.id ?? null;
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = session?.access_token ?? null;
  const [memory, setMemory] = useState<OraMemory | null>(null);
  const refreshTimers = useRef<number[]>([]);
  const conversationIdRef = useRef<string | null>(null);

  const refreshMemory = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) {
      setMemory(null);
      return;
    }
    try {
      setMemory(await loadMemory({ data: { token } }));
    } catch {
      // Keep what we have; Ora works without memory.
    }
  }, []);

  useEffect(() => {
    if (userId) void refreshMemory();
    else setMemory(null);
  }, [userId, refreshMemory]);

  useEffect(() => () => refreshTimers.current.forEach((id) => window.clearTimeout(id)), []);

  const addMessage = useCallback((from: "ora" | "user", text: string) => {
    if (from === "user") lastTyped.current = text;
    setLive((current) => [...current, { id: nextId.current++, from, text }]);
  }, []);

  // Messages from Ora, and spoken words while talking.
  function handleIncoming(payload: unknown) {
    const data = payload as { source?: string; role?: string; message?: string } | null;
    const text = typeof data?.message === "string" ? data.message.trim() : "";
    if (!text) return;
    const role = data?.source ?? data?.role;
    if (role === "user") {
      // Typed messages are added when they're sent, so skip an echo of the same text.
      if (sessionKindRef.current !== "call" || lastTyped.current === text) {
        lastTyped.current = null;
        return;
      }
      addMessage("user", text);
      return;
    }
    addMessage("ora", text);
  }

  function handleConnect({ conversationId }: { conversationId: string }) {
    conversationIdRef.current = conversationId;
    setVisitIds((ids) => new Set(ids).add(conversationId));
    const token = tokenRef.current;
    const kind = sessionKindRef.current ?? modeRef.current;
    if (!token) return;
    recordConversation({ data: { token, conversationId, mode: kind } }).catch(() => {});
  }

  function handleDisconnect() {
    // Ora hung up or the voice session dropped: carry on in chat.
    if (sessionKindRef.current === "call" && modeRef.current === "call") setMode("chat");
    sessionKindRef.current = null;
    // ElevenLabs writes the summary and analysis a little after a session ends.
    if (!tokenRef.current) return;
    refreshTimers.current.forEach((id) => window.clearTimeout(id));
    refreshTimers.current = [8000, 25000, 60000].map((delay) => window.setTimeout(() => void refreshMemory(), delay));
  }

  // Ora's update_memory client tool: it sends the full merged profile and analysis.
  async function handleUpdateMemory(params: { user_profile?: unknown; analysis?: unknown }) {
    const token = tokenRef.current;
    const conversationId = conversationIdRef.current;
    const { user_profile, analysis } = params ?? {};
    if (!token || !conversationId) return "Not saved: the person isn't logged in.";
    if (typeof user_profile !== "string" || typeof analysis !== "string") return "Not saved: missing fields.";
    try {
      await saveMemoryFromOra({
        data: { token, conversationId, mode: sessionKindRef.current ?? "chat", user_profile, analysis },
      });
      return "Saved.";
    } catch {
      return "Not saved.";
    }
  }

  const items = useMemo(() => buildThread(memory?.conversations ?? [], visitIds, live), [memory, visitIds, live]);
  const variables = memory?.variables ?? NEW_VISITOR_VARIABLES;

  return (
    <ConversationProvider
      onMessage={handleIncoming}
      onConnect={handleConnect}
      onDisconnect={handleDisconnect}
      clientTools={{ update_memory: handleUpdateMemory }}
      onError={() => setError("Something went wrong. Please try again.")}
    >
      <Thread
        items={items}
        mode={mode}
        setMode={setMode}
        variables={variables}
        addMessage={addMessage}
        sessionKindRef={sessionKindRef}
        error={error}
        setError={setError}
        loggedIn={Boolean(userId)}
      />
    </ConversationProvider>
  );
}

export default function CallScreen() {
  // Logging in or out starts a fresh page: the open session ends and nothing from the
  // previous account (or the logged-out visit) stays on screen.
  const { ready, session } = useSupabaseSession();
  const account = session?.user.id ?? "guest";
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-ink">
      <TopBar />
      {ready ? <Stage key={account} /> : <div className="flex-1" />}
    </div>
  );
}
