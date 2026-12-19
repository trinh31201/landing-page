import { useEffect, type ReactNode } from "react";
import { AudioLines, Lock, Clock, HeartHandshake } from "lucide-react";
import { LoginButton } from "@/components/login-button";
import { LANG_CHOICE_KEY, localPath, useLang, type Lang } from "@/lib/i18n";

/** Every word on the home page, in English and Japanese. */
const COPY = {
  en: {
    talkFree: "Talk to Ora, it’s free",
    talk: "Talk to Ora",
    typeMessage: "Type a message",
    skip: "Skip to content",
    home: "Ora, home",
    switchLang: "日本語",
    switchLabel: "日本語で見る",
    chatLabel: "Example: chatting with Ora",
    chat: [
      ["me", "My skin was clear all summer. Now it’s breaking out again."],
      ["ora", "That happens to a lot of people. What changed for you in the last few weeks?"],
      ["me", "Big deadline at work. I’ve been sleeping like 5 hours."],
      ["ora", "That’s a lot. Where are the new breakouts showing up most?"],
      ["me", "Mostly my chin and jaw."],
    ],
    clueLabel: "Example: a clue from Ora",
    clueIntro: "Thank you, that helps. I think I see a pattern.",
    yourClue: "YOUR CLUE",
    clueTitle: "Breakouts may follow your busy weeks",
    clueQuote: "“After that launch ended, my skin cleared up in about two weeks.”",
    clueWhy: "Your breakouts showed up during deadlines, when you slept 5 hours, and cleared when work calmed down.",
    yes: "Yes, I think so",
    notQuite: "Not quite",
    homeLabel: "Example: your Home screen in Ora",
    steps: ["Gentle cleanser", "Spot treatment", "Moisturizer"],
    date: "Saturday, Dec 5",
    hi: "Hi, Trinh",
    routine: "Night routine · 2 of 3",
    skinToday: "Skin today",
    streak: "Streak",
    streakDays: "6 days",
    month: "DEC",
    derm: "Dermatologist",
    when: "Thu · 3:30 PM",
    privacyLabel: "Example: your account and data",
    yourConversations: "Your conversations",
    savedOnly: "Saved only to your account. You can delete everything anytime.",
    deleteAccount: "Delete my account",
    features: {
      talk: {
        eyebrow: "Talk or chat, anytime",
        title: "Tell Ora what’s going on with your skin.",
        body: "Use your voice or type. Day or night, Ora listens and asks the right questions, so you don’t have to know where to start.",
      },
      clues: {
        eyebrow: "Find your clues",
        title: "See what might be behind your breakouts.",
        body: "Ora notices patterns you might miss, like stress, sleep, food, products or your cycle, and turns them into clues you can test.",
      },
      memory: {
        eyebrow: "Ora remembers you",
        title: "Your coach knows your whole story.",
        body: "Sign in and Ora learns about your acne over time: your routine, what you’ve tried, and what helps. You never have to start over.",
      },
      privacy: {
        eyebrow: "Private and safe",
        title: "Your story stays yours.",
        body: "Your conversations are saved only to your account, never sold, and you can delete them anytime. Ora is a coach, not a doctor, and works alongside your dermatologist.",
      },
    },
    heroTitle: "Your acne keeps coming back. Let’s find out why.",
    heroBody:
      "Ora is an AI acne coach. Talk or chat about your skin and your life, and Ora helps you find what might be triggering your breakouts.",
    noSignUp: "No sign-up needed to try",
    readyTitle: "Ready to find your first clue?",
    readyBody: "It takes a few minutes. No sign-up needed.",
    dayOrNight: "Here day or night",
    neverSold: "Private, never sold",
    free: "Free while in early access",
    privacy: "Privacy",
    terms: "Terms",
    oraLinkedIn: "Ora on LinkedIn",
    founderLinkedIn: "Founder on LinkedIn",
    disclaimer:
      "Ora is a general wellness coach, not a medical device or medical service. It doesn’t diagnose, treat or replace a doctor. If you’re in crisis or thinking about harming yourself, contact your local emergency number or a crisis line right away.",
  },
  ja: {
    talkFree: "無料でOraと話す",
    talk: "Oraと話す",
    typeMessage: "メッセージを入力",
    skip: "本文へ移動",
    home: "Ora ホーム",
    switchLang: "English",
    switchLabel: "View in English",
    chatLabel: "例：Oraとのチャット",
    chat: [
      ["me", "夏の間は肌がきれいだったのに、また吹き出物が出てきました。"],
      ["ora", "そういう方は多いですよ。ここ数週間で何か変わったことはありましたか？"],
      ["me", "仕事の締め切りが重なって、5時間くらいしか寝ていません。"],
      ["ora", "それは大変でしたね。新しいニキビはどのあたりに多く出ていますか？"],
      ["me", "ほとんどあごとフェイスラインです。"],
    ],
    clueLabel: "例：Oraからの手がかり",
    clueIntro: "教えてくれてありがとうございます。パターンが見えてきた気がします。",
    yourClue: "あなたの手がかり",
    clueTitle: "忙しい時期にニキビが出やすいのかもしれません",
    clueQuote: "「プロジェクトが終わったら、2週間くらいで肌が落ち着きました。」",
    clueWhy: "締め切りで5時間しか眠れなかった時期にニキビが出て、仕事が落ち着くと治まっていました。",
    yes: "そう思います",
    notQuite: "少し違う",
    homeLabel: "例：Oraのホーム画面",
    steps: ["やさしい洗顔料", "スポットケア", "保湿クリーム"],
    date: "12月5日（土）",
    hi: "こんにちは、さくらさん",
    routine: "夜のケア · 3つ中2つ",
    skinToday: "今日の肌",
    streak: "連続記録",
    streakDays: "6日",
    month: "12月",
    derm: "皮膚科",
    when: "木 · 15:30",
    privacyLabel: "例：あなたのアカウントとデータ",
    yourConversations: "あなたの会話",
    savedOnly: "あなたのアカウントにだけ保存されます。いつでもすべて削除できます。",
    deleteAccount: "アカウントを削除",
    features: {
      talk: {
        eyebrow: "声でもチャットでも、いつでも",
        title: "肌のことを、Oraに話してみてください。",
        body: "声で話しても、文字で入力してもOK。昼でも夜でも、Oraが話を聞いて大事なことを質問するので、何から話せばいいか分からなくても大丈夫です。",
      },
      clues: {
        eyebrow: "手がかりを見つける",
        title: "ニキビの裏にあるかもしれないものが見えてきます。",
        body: "ストレス、睡眠、食事、スキンケア用品、生理周期など、自分では気づきにくいパターンにOraが気づき、試せる手がかりにします。",
      },
      memory: {
        eyebrow: "Oraはあなたを覚えています",
        title: "あなたのことを全部知っているコーチ。",
        body: "ログインすると、Oraはあなたのニキビについて少しずつ学んでいきます。普段のケア、試したこと、効いたこと。毎回最初から話す必要はありません。",
      },
      privacy: {
        eyebrow: "プライバシーと安心",
        title: "あなたの話は、あなただけのもの。",
        body: "会話はあなたのアカウントにだけ保存され、販売されることはなく、いつでも削除できます。Oraは医師ではなくコーチとして、皮膚科での治療と一緒に使えます。",
      },
    },
    heroTitle: "繰り返すニキビ。その理由を一緒に見つけましょう。",
    heroBody:
      "OraはAIニキビコーチです。肌のことや毎日の生活について話したりチャットしたりすると、ニキビのきっかけになっていそうなことを一緒に探します。",
    noSignUp: "登録なしで試せます",
    readyTitle: "最初の手がかりを見つけてみませんか？",
    readyBody: "数分で終わります。登録は不要です。",
    dayOrNight: "昼でも夜でも",
    neverSold: "プライバシー保護、販売なし",
    free: "早期アクセス中は無料",
    privacy: "プライバシーポリシー",
    terms: "利用規約",
    oraLinkedIn: "OraのLinkedIn",
    founderLinkedIn: "創業者のLinkedIn",
    disclaimer:
      "Oraは一般的なウェルネスコーチであり、医療機器や医療サービスではありません。診断や治療は行わず、医師の代わりにはなりません。つらい気持ちが強いときや、自分を傷つけたいと思ったときは、すぐに救急（119）や相談窓口（よりそいホットライン 0120-279-338 など）に連絡してください。",
  },
} as const;

type Copy = (typeof COPY)[Lang];

function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/ora-logo.png" alt="" width={36} height={36} className="size-9 shrink-0 object-contain" />
      <span className="font-display text-2xl font-semibold tracking-tight text-ink">Ora</span>
    </span>
  );
}

function TalkButton({ className = "", tone = "blue" }: { className?: string; tone?: "blue" | "white" }) {
  const lang = useLang();
  const colors = tone === "white" ? "bg-white text-[#163049] hover:bg-[#EAF3FC]" : "bg-[#2D6DAE] text-white hover:bg-[#245E99]";
  return (
    <a
      href={localPath(lang, "/talk")}
      className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-7 text-lg font-semibold transition-colors ${colors} ${className}`}
    >
      <AudioLines className="size-5 shrink-0" aria-hidden="true" />
      {COPY[lang].talkFree}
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

function Composer({ t }: { t: Copy }) {
  return (
    <div className="mt-auto flex items-center gap-2 rounded-full bg-[#F3F8FD] p-1.5" aria-hidden="true">
      <span className="flex-1 pl-3 text-[#5B7189]">{t.typeMessage}</span>
      <span className="flex size-9 items-center justify-center rounded-full bg-[#2D6DAE] text-white">
        <AudioLines className="size-4" />
      </span>
    </div>
  );
}

function ChatPhone({ t }: { t: Copy }) {
  return (
    <Phone label={t.chatLabel}>
      {t.chat.map(([who, text]) => (who === "me" ? <Me key={text}>{text}</Me> : <OraSays key={text}>{text}</OraSays>))}
      <Composer t={t} />
    </Phone>
  );
}

function CluePhone({ t }: { t: Copy }) {
  return (
    <Phone label={t.clueLabel}>
      <OraSays>{t.clueIntro}</OraSays>
      <div className="rounded-[20px] bg-[#2D6DAE] p-4 text-white">
        <p className="text-[11px] font-bold tracking-[0.06em] opacity-90">{t.yourClue}</p>
        <p className="mt-1.5 font-display text-xl font-semibold leading-tight">{t.clueTitle}</p>
        <p className="mt-3 rounded-r-xl border-l-[3px] border-white/60 bg-white/10 px-3 py-2 text-[13px]">
          {t.clueQuote}
        </p>
        <p className="mt-3 text-[13px] opacity-95">
          {t.clueWhy}
        </p>
        <div className="mt-3 flex gap-2">
          <span className="flex-1 rounded-full bg-white py-2 text-center text-[13px] font-bold text-[#163049]">
            {t.yes}
          </span>
          <span className="flex-1 rounded-full bg-white/20 py-2 text-center text-[13px] font-bold">{t.notQuite}</span>
        </div>
      </div>
      <Composer t={t} />
    </Phone>
  );
}

function HomePhone({ t }: { t: Copy }) {
  const steps = t.steps.map((text, i) => ({ text, done: i !== 1 }));
  return (
    <Phone label={t.homeLabel}>
      <p className="text-[11px] font-semibold text-[#5B7189]">{t.date}</p>
      <p className="font-display text-[22px] font-semibold">{t.hi}</p>
      <div className="rounded-[18px] bg-[#F3F8FD] px-3.5 py-3">
        <p className="mb-1.5 text-[12px] font-bold text-[#3E5873]">{t.routine}</p>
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
          <p className="text-[11px] font-semibold text-[#5B7189]">{t.skinToday}</p>
          <p className="font-display text-xl font-semibold">3/5</p>
        </div>
        <div className="flex-1 rounded-2xl bg-[#F3F8FD] px-3 py-2.5">
          <p className="text-[11px] font-semibold text-[#5B7189]">{t.streak}</p>
          <p className="font-display text-xl font-semibold">{t.streakDays}</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 rounded-2xl border-[1.5px] border-[#EAF3FC] px-3 py-2.5">
        <span className="flex h-10 w-9 flex-col items-center justify-center rounded-[10px] bg-[#EAF3FC] leading-tight">
          <span className="text-[9px] font-bold text-[#2D6DAE]">{t.month}</span>
          <span className="font-display text-base font-semibold">10</span>
        </span>
        <span>
          <span className="block text-[13px] font-bold">{t.derm}</span>
          <span className="block text-[12px] text-[#3E5873]">{t.when}</span>
        </span>
      </div>
    </Phone>
  );
}

function PrivacyPhone({ t }: { t: Copy }) {
  return (
    <Phone label={t.privacyLabel}>
      <div className="flex flex-1 flex-col items-center justify-center gap-3.5 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-[#EAF3FC] text-[#2D6DAE]">
          <Lock className="size-9" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <p className="font-display text-2xl font-semibold">{t.yourConversations}</p>
        <p className="max-w-[230px] text-[#3E5873]">{t.savedOnly}</p>
        <span className="mt-2 w-full rounded-full bg-[#FBE9E6] py-3 font-semibold text-[#B4433A]">{t.deleteAccount}</span>
      </div>
    </Phone>
  );
}

/* ---------- Page ---------- */

const FEATURE_PHONES = [
  { id: "talk", Phone: ChatPhone },
  { id: "clues", Phone: CluePhone },
  { id: "memory", Phone: HomePhone },
  { id: "privacy", Phone: PrivacyPhone },
] as const;

export function Landing() {
  const lang = useLang();
  const t = COPY[lang];
  const otherLang = lang === "ja" ? "/" : "/ja";

  // Japanese browsers see the Japanese page first, unless they picked a language before.
  useEffect(() => {
    if (lang !== "en") return;
    try {
      if (localStorage.getItem(LANG_CHOICE_KEY)) return;
      if (navigator.language.toLowerCase().startsWith("ja")) window.location.replace("/ja");
    } catch {
      // Storage blocked: stay on this page.
    }
  }, [lang]);
  const remember = () => {
    try {
      localStorage.setItem(LANG_CHOICE_KEY, lang === "ja" ? "en" : "ja");
    } catch {
      // Storage blocked: the switch still works for this visit.
    }
  };

  return (
    <div id="top" className="min-h-screen bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-action focus:px-4 focus:py-3 focus:text-on-action"
      >
        {t.skip}
      </a>

      <header className="header-bar sticky top-0 z-40 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <a href="#top" className="rounded-xl" aria-label={t.home}>
            <Logo />
          </a>
          <div className="flex items-center gap-2">
            <a
              href={otherLang}
              onClick={remember}
              lang={lang === "ja" ? "en" : "ja"}
              aria-label={t.switchLabel}
              className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-ink hover:bg-sage-soft"
            >
              {t.switchLang}
            </a>
            <LoginButton />
            <a
              href={localPath(lang, "/talk")}
              className="hidden min-h-11 items-center rounded-full bg-[#163049] px-5 text-sm font-semibold text-white hover:bg-[#0F2236] sm:inline-flex dark:bg-white dark:text-[#163049]"
            >
              {t.talk}
            </a>
          </div>
        </div>
      </header>

      <main id="main">
        {/* 1. Hero */}
        <section className="flex min-h-[calc(100svh-4.5rem)] flex-col items-center justify-center px-5 pb-16 pt-10 text-center sm:px-8">
          <img src="/ora-logo.png" alt="" width={112} height={112} className="size-24 object-contain sm:size-28" />
          <h1 className="mt-7 max-w-4xl font-display text-5xl font-semibold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl">
            {t.heroTitle}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
            {t.heroBody}
          </p>
          <TalkButton className="mt-9" />
          <p className="mt-3 text-sm text-muted">{t.noSignUp}</p>
        </section>

        {/* 2–5. Features, each with one phone screen */}
        {FEATURE_PHONES.map(({ id, Phone: FeaturePhone }, index) => {
          const feature = t.features[id];
          return (
          <section
            key={id}
            id={id}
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
              <FeaturePhone t={t} />
            </div>
          </section>
          );
        })}

        {/* 6. Final call */}
        <section className="bg-[#163049] px-5 py-24 text-center text-white sm:px-8 sm:py-32">
          <img src="/ora-logo.png" alt="" width={88} height={88} className="mx-auto size-22 object-contain" />
          <h2 className="mx-auto mt-6 max-w-3xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            {t.readyTitle}
          </h2>
          <p className="mt-4 text-lg text-[#C9DEF5] sm:text-xl">{t.readyBody}</p>
          <TalkButton tone="white" className="mt-9" />
          <ul className="mx-auto mt-12 flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-[#C9DEF5]">
            <li className="inline-flex items-center gap-2">
              <Clock className="size-4" aria-hidden="true" /> {t.dayOrNight}
            </li>
            <li className="inline-flex items-center gap-2">
              <Lock className="size-4" aria-hidden="true" /> {t.neverSold}
            </li>
            <li className="inline-flex items-center gap-2">
              <HeartHandshake className="size-4" aria-hidden="true" /> {t.free}
            </li>
          </ul>
        </section>
      </main>

      <footer className="px-5 pb-16 pt-12 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium">© 2026 Ora</p>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <a href={localPath(lang, "/privacy")} className="underline underline-offset-4">
                {t.privacy}
              </a>
              <a href={localPath(lang, "/terms")} className="underline underline-offset-4">
                {t.terms}
              </a>
              <a
                href="https://www.linkedin.com/company/oracompanion/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                {t.oraLinkedIn}
              </a>
              <a
                href="https://www.linkedin.com/in/trinh312/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                {t.founderLinkedIn}
              </a>
            </nav>
          </div>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted">
            {t.disclaimer}
          </p>
        </div>
      </footer>
    </div>
  );
}
