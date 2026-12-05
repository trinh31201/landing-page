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
