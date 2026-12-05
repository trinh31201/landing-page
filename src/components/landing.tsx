import { useEffect, useId, useState, type FormEvent } from "react";
import { Menu, Moon, Phone, Sun, X } from "lucide-react";
import { AuthControls } from "@/components/auth-controls";

const CONTACT_EMAIL = "trinh@oracompanion.com";
// Formspree form URL (public). Can be overridden with VITE_SIGNUP_ENDPOINT.
const SIGNUP_ENDPOINT =
  (import.meta.env.VITE_SIGNUP_ENDPOINT as string | undefined) || "https://formspree.io/f/mgakdpoe";
const STORAGE_KEY = "ora-early-access-email";

const NAV = [
  { href: "#for-you", label: "For you" },
  { href: "#how", label: "How it works" },
  { href: "#story", label: "Story" },
  { href: "#faq", label: "FAQ" },
] as const;

const FOR_YOU = [
  {
    title: "Acne for years",
    body: "You’ve lived with it long enough to be tired of starting over.",
  },
  {
    title: "It keeps coming back",
    body: "A clearer week doesn’t last, and you’re not sure what changed.",
  },
  {
    title: "You’ve tried a lot",
    body: "Products, routines, advice. Some helped for a while. None explained it.",
  },
  {
    title: "You want to know why",
    body: "Not another promise. A clearer picture of your own skin.",
  },
] as const;

const STEPS = [
  {
    n: "1",
    title: "Tell Ora what you notice",
    body: "In your own words. Talk, or type.",
  },
  {
    n: "2",
    title: "Ora asks one question at a time",
    body: "So you can think, instead of filling out a long form.",
  },
  {
    n: "3",
    title: "Ora explains what your symptoms may mean",
    body: "Plain words. Patterns, not a diagnosis.",
  },
  {
    n: "4",
    title: "You get your possible triggers and one next step to try",
    body: "One thing to try. Not a pile of advice.",
  },
] as const;

const FAQS = [
  {
    q: "Is Ora a doctor?",
    a: "No. Ora is an AI coach, not a doctor. It doesn’t diagnose, treat, or replace a doctor.",
  },
  {
    q: "Is it free?",
    a: "Yes. It’s free for early users. You get help understanding your acne, a direct line to me, and a real say in what Ora becomes.",
  },
  {
    q: "How is it different from ChatGPT or other acne apps?",
    a: "Ora is only for acne that keeps coming back. You talk in your own words. It asks one question at a time, looks for your patterns and possible triggers, and explains what your symptoms may mean. It isn’t a general chatbot, and it isn’t a shop for products.",
  },
  {
    q: "Can I talk by voice?",
    a: "Yes, or type. Use the chat button on this page to talk, or type if you’d rather write.",
  },
  {
    q: "What happens to my data?",
    a: "What you share is used only to help you. It is never sold. You can ask to delete it anytime.",
  },
] as const;

function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/ora-logo.png" alt="" width={32} height={32} className="size-8 shrink-0 object-contain" />
      <span className="font-display text-lg font-semibold tracking-tight text-ink">Ora</span>
    </span>
  );
}

function ThemeToggle() {
  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("ora-theme", next ? "dark" : "light");
    } catch {
      /* ignore private mode */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle color theme"
      className="inline-flex size-11 items-center justify-center rounded-xl text-ink"
    >
      <Sun className="hidden size-5 dark:block" aria-hidden="true" />
      <Moon className="size-5 dark:hidden" aria-hidden="true" />
    </button>
  );
}

function SignupForm({
  submitted,
  onSubmitted,
  tone,
}: {
  submitted: string | null;
  onSubmitted: (email: string | null) => void;
  tone: "default" | "inverse";
}) {
  const reactId = useId();
  const inputId = `email-${reactId}`;
  const hintId = `hint-${reactId}`;
  const errorId = `error-${reactId}`;
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const inverse = tone === "inverse";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (String(data.get("bot-field") || "").trim()) {
      onSubmitted("ok");
      return;
    }
    const email = String(data.get("email") || "").trim();
    if (!email) {
      setError("Enter your email address.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("That email doesn’t look complete.");
      return;
    }
    setError("");
    setPending(true);
    let posted = false;
    if (SIGNUP_ENDPOINT) {
      try {
        const response = await fetch(SIGNUP_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email, _subject: "New Ora signup" }),
        });
        posted = response.ok;
      } catch {
        posted = false;
      }
    }
    setPending(false);
    if (posted) {
      try {
        localStorage.setItem(STORAGE_KEY, email);
      } catch {
        // Saving locally is optional.
      }
      onSubmitted(email);
      return;
    }
    setError(`Something went wrong. Email ${CONTACT_EMAIL} and I’ll add you.`);
  }

  if (submitted) {
    return (
      <div className={inverse ? "text-on-action" : "text-ink"} role="status">
        <p className="font-medium">You’re in. You’ll help shape Ora from the start. I’ll email you when early access opens.</p>
        <button
          type="button"
          className={`mt-3 inline-flex min-h-12 items-center text-sm underline decoration-current underline-offset-4 ${inverse ? "text-on-action" : "text-forest"}`}
          onClick={() => {
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {
              /* ignore */
            }
            onSubmitted(null);
          }}
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form
      name="early-access"
      onSubmit={onSubmit}
      noValidate
    >
      <p className="hp-field" aria-hidden="true">
        <label>
          Don’t fill this out if you’re human: <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>
      <div className="mx-auto w-full max-w-lg">
        <label htmlFor={inputId} className={`mb-2 block text-left text-sm font-medium ${inverse ? "text-on-action" : "text-ink"}`}>
          Email address
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id={inputId}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            placeholder="you@email.com"
            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
            aria-invalid={error ? true : undefined}
            className={`field h-12 min-w-0 flex-1 rounded-xl px-4 text-base ${inverse ? "field-paper" : ""}`}
          />
          <button
            type="submit"
            disabled={pending}
            className={`btn-action h-12 rounded-xl px-5 text-base font-medium ${inverse ? "btn-paper" : ""}`}
          >
            {pending ? "Sending…" : "Join & shape Ora"}
          </button>
        </div>
        <p id={hintId} className={`mt-3 text-sm leading-relaxed ${inverse ? "text-on-action" : "text-muted"}`}>
          Ora is an AI coach, not a doctor, and doesn’t diagnose.
        </p>
        {error ? (
          <p id={errorId} role="alert" className={`mt-2 text-sm font-medium ${inverse ? "text-on-action" : "text-ink"}`}>
            {error}
          </p>
        ) : null}
      </div>
    </form>
  );
}

export function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setSubmitted(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div id="top" className="min-h-screen bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-action focus:px-4 focus:py-3 focus:text-on-action"
      >
        Skip to content
      </a>

      <header className="header-bar sticky top-0 z-40 border-b border-line backdrop-blur-md">
        <div className="nav-row mx-auto h-16 max-w-6xl gap-3 px-5 sm:px-8">
          <a href="#top" className="rounded-xl" aria-label="Ora, home">
            <Logo />
          </a>
          <nav aria-label="Page" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex h-11 items-center rounded-xl px-3 text-sm text-muted hover:text-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="nav-actions flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <AuthControls className="hidden sm:flex" />
            <a
              href="#early"
              className="btn-action hidden h-11 items-center rounded-xl px-4 text-sm font-medium sm:inline-flex"
            >
              Get early access
            </a>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-xl text-ink md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
              <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
            </button>
          </div>
        </div>
        {menuOpen ? (
          <nav id="mobile-nav" aria-label="Page" className="border-t border-line px-5 py-3 md:hidden">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="flex min-h-12 items-center text-base text-ink"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <a
              href="#early"
              className="btn-action mt-2 inline-flex h-12 w-full items-center justify-center rounded-xl px-4 text-base font-medium"
              onClick={() => setMenuOpen(false)}
            >
              Get early access
            </a>
            <div className="mt-3 sm:hidden">
              <AuthControls />
            </div>
          </nav>
        ) : null}
      </header>

      <main id="main">
        <section id="early" className="hero-glow scroll-mt-24 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20">
          <div className="mx-auto max-w-4xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full bg-peach-soft px-3 py-1 text-sm font-medium text-forest">
              <span className="size-1.5 rounded-full bg-peach" aria-hidden="true" />
              Free early access · Shape Ora from day one
            </p>
            <h1 className="mx-auto mt-6 text-3xl font-semibold leading-tight tracking-tight text-forest sm:text-4xl lg:text-5xl">
              <span className="block sm:whitespace-nowrap">Your Personal AI Acne Coach.</span>
              <span className="block sm:whitespace-nowrap">From Understanding to Treatment.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted">
              Talk it through with Ora. Discover possible acne triggers, understand your skin, and find
              personalized treatment approaches that fit your needs. Ora stays with you along the way, helping you
              adjust as your skin changes.
            </p>
            <p className="mx-auto mt-3 max-w-xl text-lg font-medium text-ink">
              Sign up now to shape Ora from the beginning.
            </p>
            <div className="mt-6">
              <SignupForm submitted={submitted} onSubmitted={setSubmitted} tone="default" />
            </div>
            <div className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-3">
              <p className="text-lg font-medium text-ink">Curious to find the first clue for your acne?</p>
              <a
                href="https://app.oracompanion.com"
                className="btn-action inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-medium"
              >
                <Phone className="size-5 shrink-0" aria-hidden="true" />
                Talk to Ora
              </a>
            </div>
          </div>
        </section>

        <section id="for-you" className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
              Ora is for you if…
            </h2>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2">
              {FOR_YOU.map((item) => (
                <li key={item.title} className="shadow-card rounded-2xl bg-card p-6">
                  <h3 className="text-xl font-semibold text-forest">{item.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" className="scroll-mt-24 bg-sage-soft px-5 py-16 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-3xl font-semibold tracking-tight text-forest sm:text-4xl">How it works</h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step) => (
                <li key={step.n} className="shadow-card rounded-2xl bg-card p-6">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-sage-soft font-display text-lg font-semibold text-forest">
                    {step.n}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold leading-snug text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="example" className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24" aria-labelledby="example-title">
          <div className="mx-auto max-w-xl">
            <h2 id="example-title" className="text-center text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
              Example chat
            </h2>
            <figure className="shadow-card mt-10 rounded-2xl bg-card p-5 sm:p-8">
              <figcaption className="text-sm font-medium text-forest">Example only.</figcaption>
              <div className="mt-6 flex flex-col gap-4">
                <div className="ml-8 rounded-2xl bg-sage-soft px-4 py-3 sm:ml-16">
                  <p className="text-sm font-medium text-forest">You</p>
                  <p className="mt-1 leading-relaxed">
                    The spots along my jaw show up almost every month, just before my period. The creams I use don’t
                    seem to change that.
                  </p>
                </div>
                <div className="mr-6 rounded-2xl bg-bg px-4 py-3 sm:mr-10">
                  <p className="text-sm font-medium text-forest">Ora</p>
                  <p className="mt-1 leading-relaxed">
                    A jawline flare that keeps the same timing can point to a hormone pattern, more than to the cream
                    itself. That is not a diagnosis. It is one possible reading of what you noticed.
                  </p>
                  <p className="mt-3 leading-relaxed">
                    When the spots come, are they deep and sore, or more on the surface?
                  </p>
                </div>
              </div>
            </figure>
          </div>
        </section>

        <section id="story" className="scroll-mt-24 bg-sage-soft px-5 py-16 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-center text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
              Why I built Ora
            </h2>
            <div className="shadow-card mt-10 rounded-2xl bg-card p-6 sm:p-10">
              <p
                className="inline-flex size-11 items-center justify-center rounded-xl bg-sage-soft font-display text-lg font-semibold text-forest"
                aria-hidden="true"
              >
                T
              </p>
              <div className="mt-4 space-y-4 text-lg leading-relaxed">
                <p>I’m Trinh, a software engineer in Japan. I’ve had acne for ten years.</p>
                <p>I tried a lot of things that worked for a while and then stopped, and I still couldn’t see why it kept coming back.</p>
                <p>I built Ora so you can talk it through in your own words, see the patterns, and finally understand your skin.</p>
                <p>If you’re here early, you can write to me directly, and you get a real say in what Ora becomes.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="privacy" className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
              Privacy and trust
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-lg leading-relaxed text-muted">
              What you share is used only to help you. It is never sold. You can ask to delete it anytime.
            </p>
            <ul className="mt-10 grid gap-4 md:grid-cols-3">
              <li className="shadow-card rounded-2xl bg-card p-6">
                <h3 className="text-lg font-semibold text-forest">Only to help you</h3>
                <p className="mt-2 leading-relaxed text-muted">
                  Your words are there so Ora can look for patterns in your skin. Not for ads.
                </p>
              </li>
              <li className="shadow-card rounded-2xl bg-card p-6">
                <h3 className="text-lg font-semibold text-forest">Never sold</h3>
                <p className="mt-2 leading-relaxed text-muted">
                  Ora doesn’t sell what you share, and it doesn’t hand it to product brands.
                </p>
              </li>
              <li className="shadow-card rounded-2xl bg-card p-6">
                <h3 className="text-lg font-semibold text-forest">Delete anytime</h3>
                <p className="mt-2 leading-relaxed text-muted">
                  Ask, and I’ll delete what you’ve shared. Write to {CONTACT_EMAIL}.
                </p>
              </li>
            </ul>
          </div>
        </section>

        <section id="faq" className="scroll-mt-24 bg-sage-soft px-5 py-16 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-center text-3xl font-semibold tracking-tight text-forest sm:text-4xl">FAQ</h2>
            <div className="mt-10 divide-y divide-line overflow-hidden rounded-2xl bg-card shadow-card">
              {FAQS.map((item) => (
                <details key={item.q} className="group px-5 py-1 sm:px-6">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="text-forest group-open:hidden" aria-hidden="true">
                      +
                    </span>
                    <span className="hidden text-forest group-open:inline" aria-hidden="true">
                      –
                    </span>
                  </summary>
                  <p className="pb-4 leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="join" className="scroll-mt-24 bg-action px-5 py-16 text-on-action sm:px-8 sm:py-24">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-on-action sm:text-4xl">Help shape Ora with me</h2>
            <p className="mt-4 text-lg leading-relaxed text-on-action">
              Early access is free. You get help understanding your acne, a direct line to me, and a real say in what
              Ora becomes.
            </p>
            <div className="mt-8 text-left sm:text-center">
              <SignupForm submitted={submitted} onSubmitted={setSubmitted} tone="inverse" />
            </div>
          </div>
        </section>
      </main>

      <footer className="px-5 pb-28 pt-12 sm:px-8">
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
