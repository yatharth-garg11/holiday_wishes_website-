import { CLIENT_POST_COOLDOWN_MS } from "./constants";

const CLIENT_KEY_PREFIX = "mw_last_post_";

/**
 * Client-side UX cooldown helper (NOT a security boundary).
 * All authoritative rate limiting runs server-side in `src/lib/server/rateLimit.ts`
 * backed by persistent Firestore transactions (`_rateLimits/{hash}`).
 */
export function getClientCooldownRemainingMs(skyId: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(CLIENT_KEY_PREFIX + skyId);
    if (!raw) return 0;
    const last = Number(raw);
    if (!Number.isFinite(last)) return 0;
    return Math.max(0, last + CLIENT_POST_COOLDOWN_MS - Date.now());
  } catch {
    return 0;
  }
}

export function recordClientPostTimestamp(skyId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLIENT_KEY_PREFIX + skyId, String(Date.now()));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}
