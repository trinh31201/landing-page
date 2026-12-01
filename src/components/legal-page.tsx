import type { ReactNode } from "react";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="flex h-16 items-center justify-between px-5 sm:px-8">
        <a href="/" className="inline-flex items-center gap-2 rounded-xl" aria-label="Ora, home">
          <img src="/ora-logo.png" alt="" width={32} height={32} className="size-8 object-contain" />
          <span className="font-display text-lg font-semibold tracking-tight text-ink">Ora</span>
        </a>
        <a href="/" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm text-muted hover:text-ink">
          Back to site
        </a>
      </header>
      <main className="mx-auto max-w-2xl px-6 pb-24 pt-8">
        <h1 className="font-display text-4xl font-bold tracking-tight text-forest">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {updated}</p>
        <div className="mt-8 space-y-5 text-base leading-relaxed text-muted [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_a]:text-forest [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
      </main>
    </div>
  );
}
