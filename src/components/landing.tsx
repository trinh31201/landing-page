import type { ReactNode } from "react";
import { AudioLines, Lock, Clock, HeartHandshake } from "lucide-react";
import { LoginButton } from "@/components/login-button";

function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/ora-logo.png" alt="" width={36} height={36} className="size-9 shrink-0 object-contain" />
      <span className="font-display text-2xl font-semibold tracking-tight text-ink">Ora</span>
    </span>
  );
}

function TalkButton({ className = "", tone = "blue" }: { className?: string; tone?: "blue" | "white" }) {
  const colors = tone === "white" ? "bg-white text-[#163049] hover:bg-[#EAF3FC]" : "bg-[#2D6DAE] text-white hover:bg-[#245E99]";
  return (
    <a
      href="/talk"
      className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-7 text-lg font-semibold transition-colors ${colors} ${className}`}
    >
      <AudioLines className="size-5 shrink-0" aria-hidden="true" />
      Talk to Ora, it’s free
    </a>
  );
}

/* ---------- Phone mockups (always light, like the app) ---------- */

function Phone({ children, label }: { children: ReactNode; label: string }) {
  return (
    <figure
      aria-label={label}
      className="mx-auto w-[300px] shrink-0 rounded-[48px] bg-[#163049] p-[11px] shadow-[0_30px_60px_rgba(22,48,73,0.22)] sm:w-[320px]"
    >
      <div className="flex h-[600px] flex-col gap-2.5 overflow-hidden rounded-[38px] bg-white px-4 pb-4 pt-11 text-left text-[13.5px] leading-snug text-[#163049] sm:h-[640px]">
        {children}
      </div>
    </figure>
  );
}

function Me({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[80%] rounded-[18px] bg-[#EAF3FC] px-3.5 py-2.5">{children}</p>
    </div>
  );
}

function OraSays({ children }: { children: ReactNode }) {
  return <p className="max-w-[92%]">{children}</p>;
}

function Composer() {
  return (
    <div className="mt-auto flex items-center gap-2 rounded-full bg-[#F3F8FD] p-1.5" aria-hidden="true">
      <span className="flex-1 pl-3 text-[#5B7189]">Type a message</span>
      <span className="flex size-9 items-center justify-center rounded-full bg-[#2D6DAE] text-white">
        <AudioLines className="size-4" />
      </span>
    </div>
  );
}

function ChatPhone() {
  return (
    <Phone label="Example: chatting with Ora">
      <Me>My skin was clear all summer. Now it’s breaking out again.</Me>
      <OraSays>That happens to a lot of people. What changed for you in the last few weeks?</OraSays>
      <Me>Big deadline at work. I’ve been sleeping like 5 hours.</Me>
      <OraSays>That’s a lot. Where are the new breakouts showing up most?</OraSays>
      <Me>Mostly my chin and jaw.</Me>
      <Composer />
    </Phone>
  );
}

function CluePhone() {
  return (
    <Phone label="Example: a clue from Ora">
      <OraSays>Thank you, that helps. I think I see a pattern.</OraSays>
      <div className="rounded-[20px] bg-[#2D6DAE] p-4 text-white">
        <p className="text-[11px] font-bold tracking-[0.06em] opacity-90">YOUR CLUE</p>
        <p className="mt-1.5 font-display text-xl font-semibold leading-tight">Breakouts may follow your busy weeks</p>
        <p className="mt-3 rounded-r-xl border-l-[3px] border-white/60 bg-white/10 px-3 py-2 text-[13px]">
          “After that launch ended, my skin cleared up in about two weeks.”
        </p>
        <p className="mt-3 text-[13px] opacity-95">
          Your breakouts showed up during deadlines, when you slept 5 hours, and cleared when work calmed down.
        </p>
        <div className="mt-3 flex gap-2">
          <span className="flex-1 rounded-full bg-white py-2 text-center text-[13px] font-bold text-[#163049]">
            Yes, I think so
          </span>
          <span className="flex-1 rounded-full bg-white/20 py-2 text-center text-[13px] font-bold">Not quite</span>
        </div>
      </div>
      <Composer />
    </Phone>
  );
}

function HomePhone() {
  const steps = [
    { text: "Gentle cleanser", done: true },
    { text: "Spot treatment", done: false },
    { text: "Moisturizer", done: true },
  ];
  return (
    <Phone label="Example: your Home screen in Ora">
      <p className="text-[11px] font-semibold text-[#5B7189]">Saturday, Dec 5</p>
      <p className="font-display text-[22px] font-semibold">Hi, Trinh</p>
      <div className="rounded-[18px] bg-[#F3F8FD] px-3.5 py-3">
        <p className="mb-1.5 text-[12px] font-bold text-[#3E5873]">Night routine · 2 of 3</p>
        {steps.map((step) => (
          <div key={step.text} className="flex items-center gap-2.5 py-1">
            <span
              className={`size-5 shrink-0 rounded-full ${step.done ? "bg-[#2D6DAE]" : "border-[2.5px] border-[#2D6DAE] bg-white"}`}
            />
            <span className={step.done ? "text-[#5B7189] line-through" : ""}>{step.text}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <div className="flex-1 rounded-2xl bg-[#F3F8FD] px-3 py-2.5">
          <p className="text-[11px] font-semibold text-[#5B7189]">Skin today</p>
          <p className="font-display text-xl font-semibold">3/5</p>
        </div>
        <div className="flex-1 rounded-2xl bg-[#F3F8FD] px-3 py-2.5">
          <p className="text-[11px] font-semibold text-[#5B7189]">Streak</p>
          <p className="font-display text-xl font-semibold">6 days</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 rounded-2xl border-[1.5px] border-[#EAF3FC] px-3 py-2.5">
        <span className="flex h-10 w-9 flex-col items-center justify-center rounded-[10px] bg-[#EAF3FC] leading-tight">
          <span className="text-[9px] font-bold text-[#2D6DAE]">DEC</span>
          <span className="font-display text-base font-semibold">10</span>
        </span>
        <span>
          <span className="block text-[13px] font-bold">Dermatologist</span>
          <span className="block text-[12px] text-[#3E5873]">Thu · 3:30 PM</span>
        </span>
      </div>
    </Phone>
  );
}

function PrivacyPhone() {
  return (
    <Phone label="Example: your account and data">
      <div className="flex flex-1 flex-col items-center justify-center gap-3.5 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-[#EAF3FC] text-[#2D6DAE]">
          <Lock className="size-9" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <p className="font-display text-2xl font-semibold">Your conversations</p>
        <p className="max-w-[230px] text-[#3E5873]">Saved only to your account. You can delete everything anytime.</p>
        <span className="mt-2 w-full rounded-full bg-[#FBE9E6] py-3 font-semibold text-[#B4433A]">Delete my account</span>
      </div>
    </Phone>
  );
}

/* ---------- Page ---------- */

const FEATURES = [
  {
    id: "talk",
    eyebrow: "Talk or chat, anytime",
    title: "Tell Ora what’s going on with your skin.",
    body: "Use your voice or type. Day or night, Ora listens and asks the right questions, so you don’t have to know where to start.",
    phone: <ChatPhone />,
  },
  {
    id: "clues",
    eyebrow: "Find your clues",
    title: "See what might be behind your breakouts.",
    body: "Ora notices patterns you might miss, like stress, sleep, food, products or your cycle, and turns them into clues you can test.",
    phone: <CluePhone />,
  },
  {
    id: "memory",
    eyebrow: "Ora remembers you",
    title: "Your coach knows your whole story.",
    body: "Sign in and Ora learns about your acne over time: your routine, what you’ve tried, and what helps. You never have to start over.",
    phone: <HomePhone />,
  },
  {
    id: "privacy",
    eyebrow: "Private and safe",
    title: "Your story stays yours.",
    body: "Your conversations are saved only to your account, never sold, and you can delete them anytime. Ora is a coach, not a doctor, and works alongside your dermatologist.",
    phone: <PrivacyPhone />,
  },
] as const;

export function Landing() {
  return (
    <div id="top" className="min-h-screen bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-action focus:px-4 focus:py-3 focus:text-on-action"
      >
        Skip to content
      </a>

      <header className="header-bar sticky top-0 z-40 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <a href="#top" className="rounded-xl" aria-label="Ora, home">
            <Logo />
          </a>
          <div className="flex items-center gap-2">
            <LoginButton />
            <a
              href="/talk"
              className="hidden min-h-11 items-center rounded-full bg-[#163049] px-5 text-sm font-semibold text-white hover:bg-[#0F2236] sm:inline-flex dark:bg-white dark:text-[#163049]"
            >
              Talk to Ora
            </a>
          </div>
        </div>
      </header>

      <main id="main">
        {/* 1. Hero */}
        <section className="flex min-h-[calc(100svh-4.5rem)] flex-col items-center justify-center px-5 pb-16 pt-10 text-center sm:px-8">
          <img src="/ora-logo.png" alt="" width={112} height={112} className="size-24 object-contain sm:size-28" />
          <h1 className="mt-7 max-w-4xl font-display text-5xl font-semibold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl">
            Your acne keeps coming back. Let’s find out why.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
            Ora is an AI acne coach. Talk or chat about your skin and your life, and Ora helps you find what might be
            triggering your breakouts.
          </p>
          <TalkButton className="mt-9" />
          <p className="mt-3 text-sm text-muted">No sign-up needed to try</p>
        </section>

        {/* 2–5. Features, each with one phone screen */}
        {FEATURES.map((feature, index) => (
          <section
            key={feature.id}
            id={feature.id}
            className={`scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24 ${index % 2 === 0 ? "bg-sage-soft" : ""}`}
          >
            <div
              className={`mx-auto flex max-w-6xl flex-col items-center gap-12 md:gap-20 ${
                index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
              }`}
            >
              <div className="max-w-xl flex-1 text-center md:text-left">
                <p className="text-sm font-bold uppercase tracking-[0.08em] text-forest">{feature.eyebrow}</p>
                <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
                  {feature.title}
                </h2>
                <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{feature.body}</p>
              </div>
              {feature.phone}
            </div>
          </section>
        ))}

        {/* 6. Final call */}
        <section className="bg-[#163049] px-5 py-24 text-center text-white sm:px-8 sm:py-32">
          <img src="/ora-logo.png" alt="" width={88} height={88} className="mx-auto size-22 object-contain" />
          <h2 className="mx-auto mt-6 max-w-3xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Ready to find your first clue?
          </h2>
          <p className="mt-4 text-lg text-[#C9DEF5] sm:text-xl">It takes a few minutes. No sign-up needed.</p>
          <TalkButton tone="white" className="mt-9" />
          <ul className="mx-auto mt-12 flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-[#C9DEF5]">
            <li className="inline-flex items-center gap-2">
              <Clock className="size-4" aria-hidden="true" /> Here day or night
            </li>
            <li className="inline-flex items-center gap-2">
              <Lock className="size-4" aria-hidden="true" /> Private, never sold
            </li>
            <li className="inline-flex items-center gap-2">
              <HeartHandshake className="size-4" aria-hidden="true" /> Free while in early access
            </li>
          </ul>
        </section>
      </main>

      <footer className="px-5 pb-16 pt-12 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium">© 2026 Ora</p>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <a href="/privacy" className="underline underline-offset-4">
                Privacy
              </a>
              <a href="/terms" className="underline underline-offset-4">
                Terms
              </a>
              <a
                href="https://www.linkedin.com/company/oracompanion/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                Ora on LinkedIn
              </a>
              <a
                href="https://www.linkedin.com/in/trinh312/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                Founder on LinkedIn
              </a>
            </nav>
          </div>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted">
            Ora is a general wellness coach, not a medical device or medical service. It doesn’t diagnose, treat or
            replace a doctor. If you’re in crisis or thinking about harming yourself, contact your local emergency
            number or a crisis line right away.
          </p>
        </div>
      </footer>
    </div>
  );
}
