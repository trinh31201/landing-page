import { useEffect, useRef, useState } from "react";
import {
  ConversationProvider,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { Mic, MicOff, Phone, Square } from "lucide-react";

const AGENT_ID = "agent_0801m8jr36r3eywrvkmy8grnsg6a";

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")} : ${String(s).padStart(2, "0")}`;
}

function TopBar() {
  return (
    <header className="flex h-16 items-center justify-between px-5 sm:px-8">
      <a href="/" className="inline-flex items-center gap-2 rounded-xl" aria-label="Ora, home">
        <img src="/ora-logo.png" alt="" width={32} height={32} className="size-8 object-contain" />
        <span className="font-display text-lg font-semibold tracking-tight text-ink">Ora</span>
      </a>
    </header>
  );
}

function StartStep({
  error,
  connecting,
  onStart,
}: {
  error: string | null;
  connecting: boolean;
  onStart: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
      <button
        type="button"
        onClick={onStart}
        disabled={connecting}
        aria-label="Start a call with Ora"
        className="flex aspect-square items-center justify-center rounded-xl bg-[#E6F3FC] text-white transition-colors hover:bg-[#DCEEFA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
        style={{ width: "min(600px, 100%, 62dvh)" }}
      >
        <Phone className="size-11 fill-current" aria-hidden="true" />
      </button>
      {error ? (
        <p role="alert" className="mt-5 text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}
      <p className="mt-12 max-w-sm text-sm leading-relaxed text-muted">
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
    </main>
  );
}

function CallStep({ seconds }: { seconds: number }) {
  const { status } = useConversationStatus();
  const { endSession } = useConversationControls();
  const { isMuted, setMuted } = useConversationInput();
  const { isSpeaking } = useConversationMode();
  const connected = status === "connected";

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-6 pb-8 text-center">
      <h1 className="font-display text-3xl font-bold text-forest">Ora</h1>
      <p className="mt-1 text-sm tabular-nums text-muted" role="timer" aria-live="off">
        {connected ? formatTime(seconds) : "Connecting…"}
      </p>
      <div className="flex flex-1 items-center justify-center">
        <div
          className="size-56 rounded-full bg-[#E6F3FC] transition-transform duration-300 ease-out"
          style={{
            transform: isSpeaking ? "scale(1.12)" : "scale(1)",
            boxShadow: isSpeaking
              ? "0 0 0 28px #F1F8FD, 0 0 0 56px #F7FBFE"
              : "0 0 0 28px #F1F8FD",
          }}
          aria-hidden="true"
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {connected ? (isSpeaking ? "Ora is speaking" : "Ora is listening") : "Connecting"}
      </p>
      <div className="flex w-full max-w-md overflow-hidden rounded-2xl border border-[#E6E6E6] bg-white">
        <button
          type="button"
          onClick={() => setMuted(!isMuted)}
          className="flex h-20 flex-1 items-center justify-center gap-2 text-ink hover:bg-[#F1F8FD]"
        >
          {isMuted ? <MicOff className="size-5" aria-hidden="true" /> : <Mic className="size-5" aria-hidden="true" />}
          {isMuted ? "Unmute" : "Mute"}
        </button>
        <button
          type="button"
          onClick={() => endSession()}
          className="flex h-20 flex-1 items-center justify-center gap-2 border-l border-[#E6E6E6] text-ink hover:bg-[#F1F8FD]"
        >
          <Square className="size-4 fill-current" aria-hidden="true" />
          End call
        </button>
      </div>
      <p className="mt-6 text-sm text-muted">Ora can make mistakes. Always double-check info.</p>
    </main>
  );
}

function Stage({
  error,
  setError,
}: {
  error: string | null;
  setError: (message: string | null) => void;
}) {
  const [phase, setPhase] = useState<"start" | "call">("start");
  const [seconds, setSeconds] = useState(0);
  const { status } = useConversationStatus();
  const { startSession } = useConversationControls();
  const wasConnected = useRef(false);

  // Count the call time while connected.
  useEffect(() => {
    if (status !== "connected") return;
    wasConnected.current = true;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Return to the start screen when the call ends.
  useEffect(() => {
    if (phase === "call" && status === "disconnected" && wasConnected.current) {
      wasConnected.current = false;
      setPhase("start");
    }
  }, [status, phase]);

  async function handleStart() {
    setError(null);
    setSeconds(0);
    wasConnected.current = false;
    setPhase("call");
    try {
      await startSession({ agentId: AGENT_ID });
    } catch {
      setPhase("start");
      setError(
        "We couldn’t start the call. Please allow microphone access in your browser and try again.",
      );
    }
  }

  if (phase === "call") return <CallStep seconds={seconds} />;
  return <StartStep error={error} connecting={false} onStart={handleStart} />;
}

export default function CallScreen() {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink">
      <style>{"elevenlabs-convai{display:none !important}"}</style>
      <TopBar />
      <ConversationProvider
        onError={() =>
          setError("Something went wrong with the call. Please try again.")
        }
      >
        <Stage error={error} setError={setError} />
      </ConversationProvider>
    </div>
  );
}
