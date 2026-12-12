import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ConversationProvider,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { FileText, LoaderCircle, MessageSquare, Mic, MicOff, Phone, Plus } from "lucide-react";
import { GuestStage } from "@/components/guest-talk";
import { linkGuestIntake } from "@/lib/guest-intake";
import { LoginButton } from "@/components/login-button";
import { Composer, ORB_STYLE, OraAvatar, Orb } from "@/components/talk-parts";
import {
  loadMemory,
  NEW_VISITOR_VARIABLES,
  recordConversation,
  saveMemoryFromOra,
  startConversation,
  type OraMemory,
  type OraVariables,
} from "@/lib/ora-memory";
import {
  ACCEPT,
  attachmentUrl,
  prepareFile,
  storeAttachment,
  type Attachment,
} from "@/lib/ora-files";
import { loadMessages, saveMessage, type ChatMessage } from "@/lib/ora-messages";
import { keepForSignIn, keptMessage, peekKeptAnswers, saveKeptIntake, takeKeptAnswers } from "@/lib/intake";
import { GuestIntake, SignedInClue } from "@/components/guest-intake";
import { getSupabase, useSupabaseSession } from "@/lib/supabase";

type Mode = "chat" | "call";

/** Session limit for logged-in users. Needs the "max duration" override allowed on the agent. */
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Shown when this week's free 30 minutes are used up. A conversation already going is never cut off. */
function limitMessage(resetsAt: string) {
  return `You’ve used your free 30 minutes with Ora this week. Your chats are saved, and you can talk again on ${WEEKDAYS[new Date(resetsAt).getDay()]}.`;
}

/** Messages from the same sender within this gap share one timestamp, as in most chat apps. */
const GROUP_GAP_MS = 5 * 60 * 1000;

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

function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** "Today", "Yesterday", "Mon, Dec 1", or "Mon, Dec 1, 2025" for other years. */
function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(iso) === dayKey(today.toISOString())) return "Today";
  if (dayKey(iso) === dayKey(yesterday.toISOString())) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(d.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }),
  });
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/** The end of the thread as plain text, so a new session can carry on where the last one stopped. */
function recentMessages(messages: ChatMessage[]) {
  let text = messages
    .slice(-30)
    .map((m) => {
      const sent = m.attachment ? `(sent ${m.attachment.type.startsWith("image/") ? "a photo" : "a file"}) ` : "";
      return `${m.from === "user" ? "Person" : "Ora"}: ${sent}${m.text}`;
    })
    .join("\n");
  if (text.length > 6000) text = text.slice(text.length - 6000);
  return text || "None.";
}

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")} : ${String(s).padStart(2, "0")}`;
}

function TypingDots() {
  return (
    <div className="flex items-start gap-4" role="status" aria-label="Ora is typing">
      <OraAvatar />
      <span className="mt-3 flex gap-1.5">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="size-2 animate-bounce rounded-full bg-[#A8B0AC]"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </div>
  );
}

/** A sent photo (as a thumbnail) or file (as a chip). Clicking opens it in a new tab. */
function AttachmentView({ attachment }: { attachment: Attachment }) {
  const [url, setUrl] = useState<string | null>(null);
  const isImage = attachment.type.startsWith("image/");

  useEffect(() => {
    let alive = true;
    attachmentUrl(attachment.path)
      .then((signed) => alive && setUrl(signed))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [attachment.path]);

  if (isImage) {
    return (
      <a
        href={url ?? undefined}
        target="_blank"
        rel="noreferrer"
        aria-label={`Photo: ${attachment.name}`}
        className="block size-52 overflow-hidden rounded-[1.25rem] bg-[#F3F3F3]"
      >
        {url ? <img src={url} alt="" className="size-full object-cover" /> : null}
      </a>
    );
  }
  return (
    <a
      href={url ?? undefined}
      target="_blank"
      rel="noreferrer"
      className="flex max-w-72 items-center gap-3 rounded-2xl bg-[#F3F3F3] px-4 py-3 text-base hover:bg-[#EAEAEA]"
    >
      <FileText className="size-5 flex-none text-[#3F6B95]" aria-hidden="true" />
      <span className="truncate">{attachment.name}</span>
    </a>
  );
}

function MessageList({
  messages,
  hasMore,
  loadingOlder,
  onLoadOlder,
  typing,
}: {
  messages: ChatMessage[];
  hasMore: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  typing: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstId = messages[0]?.id;
  const lastId = messages.at(-1)?.id;
  const prev = useRef<{ firstId?: string; lastId?: string; height: number }>({ height: 0 });

  // Like any chat app: start at the newest message, follow new ones while you're at the bottom,
  // and keep your place when earlier messages load above.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const before = prev.current;
    if (before.firstId && firstId !== before.firstId && lastId === before.lastId) {
      el.scrollTop += el.scrollHeight - before.height;
    } else {
      const nearBottom = before.height - el.clientHeight - el.scrollTop < 160;
      if (!before.lastId || nearBottom || messages.at(-1)?.from === "user")
        el.scrollTop = el.scrollHeight;
    }
    prev.current = { firstId, lastId, height: el.scrollHeight };
  }, [firstId, lastId, messages, typing]);

  return (
    <div
      ref={scrollRef}
      className="mt-2 flex min-h-0 flex-1 flex-col overflow-y-auto pb-6"
      aria-live="polite"
    >
      {hasMore ? (
        <button
          type="button"
          onClick={onLoadOlder}
          disabled={loadingOlder}
          className="mx-auto mb-6 rounded-full border border-[#E6E6E6] px-4 py-2 text-sm text-[#7A857F] hover:bg-[#F3F3F3]"
        >
          {loadingOlder ? "Loading…" : "Load earlier messages"}
        </button>
      ) : null}
      {messages.map((message, index) => {
        const before = messages[index - 1];
        const after = messages[index + 1];
        const newDay = !before || dayKey(before.at) !== dayKey(message.at);
        const startsGroup =
          newDay ||
          before.from !== message.from ||
          Date.parse(message.at) - Date.parse(before.at) > GROUP_GAP_MS;
        const endsGroup =
          !after ||
          after.from !== message.from ||
          dayKey(after.at) !== dayKey(message.at) ||
          Date.parse(after.at) - Date.parse(message.at) > GROUP_GAP_MS;
        return (
          <Fragment key={message.id}>
            {newDay ? (
              <div className="my-6 flex items-center gap-3 text-sm text-[#7A857F]">
                <span className="h-px flex-1 bg-[#E6E6E6]" />
                {dayLabel(message.at)}
                <span className="h-px flex-1 bg-[#E6E6E6]" />
              </div>
            ) : null}
            <div className={startsGroup ? "mt-6" : "mt-2"}>
              {message.from === "user" ? (
                <div className="flex flex-col items-end gap-2">
                  {message.attachment ? <AttachmentView attachment={message.attachment} /> : null}
                  {message.text ? (
                    <div className="w-fit max-w-[85%] rounded-[1.75rem] bg-[#F3F3F3] px-5 py-3 text-lg whitespace-pre-line">
                      {message.text}
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="flex items-start gap-4">
                  {startsGroup ? (
                    <OraAvatar />
                  ) : (
                    <span className="w-9 flex-none" aria-hidden="true" />
                  )}
                  <p className="max-w-[44rem] text-xl leading-relaxed whitespace-pre-line">
                    {message.text}
                  </p>
                </div>
              )}
              {endsGroup ? (
                <time
                  dateTime={message.at}
                  className={`mt-1 block text-xs text-[#9AA39E] ${message.from === "user" ? "text-right" : "pl-13"}`}
                >
                  {timeLabel(message.at)}
                </time>
              ) : null}
            </div>
          </Fragment>
        );
      })}
      {typing ? (
        <div className="mt-6">
          <TypingDots />
        </div>
      ) : null}
    </div>
  );
}

function Thread({
  messages,
  ready,
  hasMore,
  loadingOlder,
  onLoadOlder,
  mode,
  setMode,
  variables,
  addMessage,
  sessionKindRef,
  error,
  setError,
  userId,
  getToken,
}: {
  messages: ChatMessage[];
  ready: boolean;
  hasMore: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  mode: Mode;
  setMode: (mode: Mode) => void;
  variables: OraVariables;
  addMessage: (from: "ora" | "user", text: string, attachment?: Attachment) => void;
  sessionKindRef: { current: Mode | null };
  error: string | null;
  setError: (message: string | null) => void;
  userId: string;
  getToken: () => string | null;
}) {
  const { status } = useConversationStatus();
  const { startSession, endSession, sendUserMessage, sendMultimodalMessage, uploadFile } =
    useConversationControls();
  const { isMuted, setMuted } = useConversationInput();
  const { isSpeaking } = useConversationMode();
  /** Things to send once a session connects (typed while none was open). */
  const pending = useRef<Array<() => void>>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const [sendingFile, setSendingFile] = useState(false);
  const connected = status === "connected";
  const idle = status === "disconnected";
  const continuing = messages.length > 0;

  // Start a session of the given kind, carrying the thread so far. The server checks this week's
  // free time first and hands out a one-time token; Ora won't connect without one.
  const starting = useRef(false);
  const start = useCallback(
    (kind: Mode) => {
      if (starting.current) return;
      starting.current = true;
      setError(null);
      sessionKindRef.current = kind;
      // Continuing the thread (by text or voice), Ora says nothing until the person does;
      // only a brand-new voice conversation opens with a greeting.
      const greeting = kind === "call" && !continuing ? variables.greeting : "";
      const failed = (message: string) => {
        sessionKindRef.current = null;
        pending.current = [];
        setError(message);
        if (kind === "call") setMode("chat");
      };
      (async () => {
        const token = getToken();
        if (!token) return failed("Please log in again to talk with Ora.");
        let conversationToken: string;
        try {
          const result = await startConversation({ data: { token, mode: kind } });
          if (!result.allowed) return failed(limitMessage(result.usage.resetsAt));
          if (!result.conversationToken) return failed("We couldn’t reach Ora. Please try again.");
          conversationToken = result.conversationToken;
        } catch {
          return failed("We couldn’t reach Ora. Please try again.");
        }
        try {
          await startSession({
            conversationToken,
            // Shows as the user in ElevenLabs' conversation history; matches the Supabase account.
            userId,
            textOnly: kind === "chat",
            // The 30-minute limit is set on the agent itself, so it can't be changed from the browser.
            overrides: { conversation: { textOnly: kind === "chat" } },
            dynamicVariables: { ...variables, greeting, recent_messages: recentMessages(messages) },
          });
        } catch {
          failed(
            kind === "call"
              ? "We couldn’t start talking. Please allow microphone access in your browser and try again."
              : "We couldn’t reach Ora. Please try again.",
          );
        }
      })().finally(() => {
        starting.current = false;
      });
    },
    [continuing, getToken, messages, sessionKindRef, setError, setMode, startSession, userId, variables],
  );

  // Talk mode: once any chat session has closed, open a voice session. It starts on the next
  // tick, so React's development double-mount cancels the timer instead of a live session.
  useEffect(() => {
    if (mode !== "call" || !idle) return;
    const timer = window.setTimeout(() => start("call"), 0);
    return () => window.clearTimeout(timer);
  }, [mode, idle, start]);

  // Messages and files sent while no session was open go out as soon as one connects.
  useEffect(() => {
    if (!connected) return;
    const jobs = pending.current;
    pending.current = [];
    for (const job of jobs) job();
  }, [connected]);

  function whenConnected(job: () => void) {
    if (connected) return job();
    pending.current.push(job);
    if (idle) start("chat");
  }

  function send(text: string) {
    addMessage("user", text);
    whenConnected(() => sendUserMessage(text));
  }

  // Answers a guest gave to the welcome questions before signing in: mark them done on the account
  // and save each answer, then send them once into the chat, so Ora answers here and saves them to
  // memory. The chat message is only for an empty thread.
  const sentKept = useRef(false);
  useEffect(() => {
    if (!ready || sentKept.current) return;
    sentKept.current = true;
    const kept = takeKeptAnswers();
    if (!kept) return;
    const supabase = getSupabase();
    if (supabase) void saveKeptIntake(supabase, kept);
    const token = getToken();
    if (kept.guestId && token) void linkGuestIntake({ data: { token, guestId: kept.guestId } }).catch(() => {});
    if (messages.length === 0) send(keptMessage(kept));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // The "+" button: a photo or file, saved privately and handed to Ora to look at.
  async function sendFile(picked: File) {
    setError(null);
    setSendingFile(true);
    try {
      const file = await prepareFile(picked);
      const attachment = await storeAttachment(userId, file);
      addMessage("user", "", attachment);
      await new Promise<void>((resolve, reject) =>
        whenConnected(() => {
          uploadFile(file)
            .then(({ fileId }) => {
              sendMultimodalMessage({ fileIds: [fileId] });
              resolve();
            })
            .catch(reject);
        }),
      );
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "That file didn’t send. Please try again.");
    } finally {
      setSendingFile(false);
    }
  }

  // Count the call time while a voice session is connected.
  const [callSeconds, setCallSeconds] = useState(0);
  useEffect(() => {
    if (mode !== "call" || !connected) return;
    setCallSeconds(0);
    const id = window.setInterval(() => setCallSeconds((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [mode, connected]);

  function talk() {
    setMode("call");
    if (!idle) endSession(); // close the chat session; the effect above opens the voice one
  }

  function switchToChat() {
    setMode("chat");
    endSession();
  }

  const inCall = mode === "call";
  const callLabel = connected ? `Call started · ${formatTime(callSeconds)}` : "Connecting…";

  const left = inCall ? (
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
  ) : (
    <>
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        disabled={sendingFile}
        aria-label="Send a photo or file"
        className="flex size-10 items-center justify-center rounded-full text-ink hover:bg-[#F3F3F3] disabled:opacity-60"
      >
        {sendingFile ? (
          <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />
        ) : (
          <Plus className="size-6" aria-hidden="true" />
        )}
      </button>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void sendFile(file);
        }}
      />
    </>
  );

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
  // Ora is "typing" while a typed message waits for its reply.
  const typing = !inCall && messages.at(-1)?.from === "user" && !idle;

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-5 pb-6 sm:px-8">
      {inCall ? (
        <>
          <p className="mt-2 text-center text-lg text-[#7A857F]" role="status">
            {callLabel}
          </p>
          <div className="mt-6 mb-4 flex justify-center">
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
        </>
      ) : null}
      {!ready ? (
        <div className="flex-1" />
      ) : messages.length === 0 && !inCall ? (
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
        <MessageList
          messages={messages}
          hasMore={hasMore}
          loadingOlder={loadingOlder}
          onLoadOlder={onLoadOlder}
          typing={typing}
        />
      )}

      {error ? (
        <p role="alert" className="mb-3 text-center text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}

      <Composer
        onSend={send}
        outlined={!inCall}
        left={left}
        right={right}
        placeholder={continuing ? "Type a message" : "Send a message to start a chat"}
      />
      <p className="mt-4 text-center text-sm text-muted">
        Ora can make mistakes. Always double-check info.
      </p>
    </main>
  );
}

/** The Talk page for logged-in visitors: one ongoing thread, saved message by message. */
function Stage() {
  const [mode, setMode] = useState<Mode>("chat");
  const [error, setError] = useState<string | null>(null);
  const modeRef = useRef<Mode>("chat");
  modeRef.current = mode;
  /** Kind of the session that's open (or opening), so an ended voice session drops back to chat. */
  const sessionKindRef = useRef<Mode | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const lastTyped = useRef<string | null>(null);

  // The thread: newest page first, older pages on request.
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [ready, setReady] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  useEffect(() => {
    loadMessages()
      .then((page) => {
        setMessages(page.messages);
        setHasMore(page.hasMore);
      })
      .catch(() => setError("We couldn’t load your messages. Please reload the page."))
      .finally(() => setReady(true));
  }, []);

  async function loadOlder() {
    if (!messages[0] || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await loadMessages(messages[0].at);
      setMessages((current) => [...page.messages, ...current]);
      setHasMore(page.hasMore);
    } catch {
      // Leave the button so they can try again.
    } finally {
      setLoadingOlder(false);
    }
  }

  // Ora's memory of them (profile, analysis, last summary), passed to each new session.
  const { session } = useSupabaseSession();
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = session?.access_token ?? null;
  const getToken = useCallback(() => tokenRef.current, []);
  const [memory, setMemory] = useState<OraMemory | null>(null);
  const refreshTimers = useRef<number[]>([]);

  const refreshMemory = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) return;
    try {
      setMemory(await loadMemory({ data: { token } }));
    } catch {
      // Keep what we have; Ora works without memory.
    }
  }, []);

  useEffect(() => {
    void refreshMemory();
    const timers = refreshTimers.current;
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [refreshMemory]);

  // Every message is shown and saved the moment it's sent or received.
  const addMessage = useCallback((from: "ora" | "user", text: string, attachment?: Attachment) => {
    if (from === "user" && text) lastTyped.current = text;
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      from,
      text,
      at: new Date().toISOString(),
      ...(attachment ? { attachment } : {}),
    };
    setMessages((current) => [...current, message]);
    saveMessage(
      message,
      conversationIdRef.current,
      sessionKindRef.current ?? modeRef.current,
    ).catch(() => setError("A message didn’t save. Check your connection."));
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
    const token = tokenRef.current;
    if (!token) return;
    const kind = sessionKindRef.current ?? modeRef.current;
    recordConversation({ data: { token, conversationId, mode: kind } }).catch(() => {});
  }

  function handleDisconnect() {
    // Ora hung up or the voice session dropped: carry on in chat.
    if (sessionKindRef.current === "call" && modeRef.current === "call") setMode("chat");
    sessionKindRef.current = null;
    // ElevenLabs writes its notes a little after a session ends; then memory can update.
    refreshTimers.current.forEach((id) => window.clearTimeout(id));
    refreshTimers.current = [8000, 25000, 60000].map((delay) =>
      window.setTimeout(() => void refreshMemory(), delay),
    );
  }

  // Ora's update_memory client tool: it sends the full merged profile and analysis.
  async function handleUpdateMemory(params: { user_profile?: unknown; analysis?: unknown }) {
    const token = tokenRef.current;
    const conversationId = conversationIdRef.current;
    const { user_profile, analysis } = params ?? {};
    if (!token || !conversationId) return "Not saved: the person isn't logged in.";
    if (typeof user_profile !== "string" || typeof analysis !== "string")
      return "Not saved: missing fields.";
    try {
      await saveMemoryFromOra({
        data: {
          token,
          conversationId,
          mode: sessionKindRef.current ?? "chat",
          user_profile,
          analysis,
        },
      });
      return "Saved.";
    } catch {
      return "Not saved.";
    }
  }

  const variables = useMemo(() => memory?.variables ?? NEW_VISITOR_VARIABLES, [memory]);

  return (
    <ConversationProvider
      onMessage={handleIncoming}
      onConnect={handleConnect}
      onDisconnect={handleDisconnect}
      clientTools={{ update_memory: handleUpdateMemory }}
      onError={() => setError("Something went wrong. Please try again.")}
    >
      <Thread
        messages={messages}
        ready={ready}
        hasMore={hasMore}
        loadingOlder={loadingOlder}
        onLoadOlder={loadOlder}
        mode={mode}
        setMode={setMode}
        variables={variables}
        addMessage={addMessage}
        sessionKindRef={sessionKindRef}
        error={error}
        setError={setError}
        userId={session?.user.id ?? ""}
        getToken={getToken}
      />
    </ConversationProvider>
  );
}

/**
 * A guest who just signed in from their clue card sees it again first, with "Yes, I think so" and
 * "Not quite, let's talk". Either opens the chat, which sends their answers, clue and reply to Ora.
 */
function SignedIn() {
  const { session } = useSupabaseSession();
  const [kept, setKept] = useState(() => {
    const found = peekKeptAnswers();
    return found?.clue && !found.reply ? found : null;
  });
  // Signed in without the welcome questions (for example straight from "Sign in"): ask them first,
  // the same as the app. Their answers and clue then go the same way as a guest's who signed in.
  const [asking, setAsking] = useState(() => {
    const meta = session?.user.user_metadata ?? {};
    return !meta.ora_intake_at && !meta.ora_intake_skipped && !peekKeptAnswers();
  });
  if (asking) {
    return (
      <GuestIntake
        onClue={(found) => {
          keepForSignIn(found);
          setKept(found);
          setAsking(false);
        }}
        onSkip={() => {
          void getSupabase()
            ?.auth.updateUser({ data: { ora_intake_at: new Date().toISOString(), ora_intake_skipped: true } })
            .catch(() => {});
          setAsking(false);
        }}
      />
    );
  }
  if (kept) {
    return (
      <SignedInClue
        kept={kept}
        onDone={(answered) => {
          keepForSignIn(answered);
          setKept(null);
        }}
      />
    );
  }
  return <Stage />;
}

export default function CallScreen() {
  // Logged-in visitors get the ongoing thread with memory; everyone else the original page.
  // Logging in or out starts fresh: the open session ends and nothing from before stays on screen.
  const { ready, session } = useSupabaseSession();
  const account = session?.user.id ?? "guest";
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-ink">
      <TopBar />
      {!ready ? (
        <div className="flex-1" />
      ) : session ? (
        <SignedIn key={account} />
      ) : (
        <GuestStage key={account} />
      )}
    </div>
  );
}
