import { createIsomorphicFn } from "@tanstack/react-start";

/**
 * Ora lives on two hosts served by this one site:
 * - the landing page (www.oracompanion.com), and
 * - the app (app.oracompanion.com), where "/" is the Talk page and people log in.
 * On localhost both work, with the Talk page at /talk.
 */
export const APP_URL = ((import.meta.env.VITE_APP_URL as string | undefined) || "https://app.oracompanion.com").replace(
  /\/+$/,
  "",
);
const APP_HOST = new URL(APP_URL).host;

export type HostKind = "app" | "landing" | "local";

function kindOf(host: string): HostKind {
  const name = host.split(":")[0];
  if (host === APP_HOST) return "app";
  if (name === "localhost" || name === "127.0.0.1" || name.endsWith(".local")) return "local";
  return "landing";
}

/** Which host this request (server) or page (browser) is on. */
export const getHostKind = createIsomorphicFn()
  .server(async (): Promise<HostKind> => {
    const { getRequestHost } = await import("@tanstack/react-start/server");
    return kindOf(getRequestHost({ xForwardedHost: true }));
  })
  .client(async (): Promise<HostKind> => kindOf(window.location.host));

/** Same as getHostKind, for code that only runs in the browser. */
export function browserHostKind(): HostKind {
  return kindOf(window.location.host);
}

/** Where "Talk to Ora" goes from the landing page. */
export function talkHref(kind: HostKind) {
  return kind === "local" ? "/talk" : APP_URL;
}
