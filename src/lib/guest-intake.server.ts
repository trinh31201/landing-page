import { getRequestIP } from "@tanstack/react-start/server";

/**
 * A guest isn't signed in, so each Claude call for the welcome questions is limited per visitor (IP).
 * One run through the questions is about 10 calls (6 reactions, a summary or two, the clue); this
 * allows a few runs an hour. It's kept in this server instance's memory, so it's a soft limit that
 * stops casual misuse, not a hard cap across every instance.
 */
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = 40;
const calls = new Map<string, number[]>();

export function checkGuestLimit() {
  const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
  const now = Date.now();
  const recent = (calls.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= LIMIT) throw new Error("Too many requests.");
  recent.push(now);
  calls.set(ip, recent);
  // Don't let the map grow forever on a long-lived instance.
  if (calls.size > 5000) {
    for (const [key, times] of calls) if (times.every((at) => now - at >= WINDOW_MS)) calls.delete(key);
  }
}
