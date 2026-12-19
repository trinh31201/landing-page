import { useRouterState } from "@tanstack/react-router";

/**
 * The site's languages. Japanese pages live under /ja (/ja, /ja/talk, /ja/privacy, /ja/terms) and
 * share the English pages' components, which pick their words with useLang().
 */
export type Lang = "en" | "ja";

export function langOf(pathname: string): Lang {
  return pathname === "/ja" || pathname.startsWith("/ja/") ? "ja" : "en";
}

/** The language of the page being shown. */
export function useLang(): Lang {
  return useRouterState({ select: (state) => langOf(state.location.pathname) });
}

/** The language of the current page, outside React (browser only; English on the server). */
export function pageLang(): Lang {
  return typeof window === "undefined" ? "en" : langOf(window.location.pathname);
}

/** A site path in the given language: "/talk" becomes "/ja/talk" in Japanese. */
export function localPath(lang: Lang, path: string) {
  if (lang === "en") return path;
  return path === "/" ? "/ja" : `/ja${path}`;
}

/** The same page in the other language. */
export function otherLangPath(pathname: string) {
  if (langOf(pathname) === "ja") return pathname.replace(/^\/ja(?=\/|$)/, "") || "/";
  return localPath("ja", pathname);
}

/** Remembers a language the visitor picked, so the home page doesn't switch it back. */
export const LANG_CHOICE_KEY = "ora-lang";
