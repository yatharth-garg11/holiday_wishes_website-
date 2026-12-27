import crypto from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { getFirebaseAdminServices } from "./firebaseAdmin";

export class RateLimitUnavailableError extends Error {
  constructor(message = "Rate limiter is temporarily unavailable. Please try again shortly.") {
    super(message);
    this.name = "RateLimitUnavailableError";
  }
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
  reason?: string;
}

interface LimitRule {
  scope: string;
  identifier: string;
  maxRequests: number;
  windowMs: number;
  message: string;
}

function hashRateLimitKey(scope: string, identifier: string): string {
  const salt = process.env.RATE_LIMIT_HASH_SALT ?? "midnight-wishes-v1";
  const digest = crypto
    .createHash("sha256")
    .update(`${salt}:${scope}:${identifier}`)
    .digest("hex")
    .slice(0, 32);
  return `${scope}_${digest}`;
}

/**
 * Atomic, persistent fixed-window rate limiter backed by Firestore (`_rateLimits/{hash}`).
 * Works identically across multiple Vercel serverless instances with zero paid services.
 * Fails CLOSED if Firestore is unavailable so protection is never silently bypassed.
 */
async function enforceRules(rules: LimitRule[]): Promise<RateLimitResult> {
  let db;
  try {
    ({ db } = getFirebaseAdminServices());
  } catch {
    throw new RateLimitUnavailableError();
  }

  const now = Date.now();
  const refs = rules.map((r) => ({
    rule: r,
    ref: db.collection("_rateLimits").doc(hashRateLimitKey(r.scope, r.identifier)),
  }));

  try {
    return await db.runTransaction(async (tx) => {
      const snaps = await Promise.all(refs.map((entry) => tx.get(entry.ref)));

      let maxRetrySec = 0;
      let blockedMessage = "";
      const updates: Array<{
        ref: FirebaseFirestore.DocumentReference;
        windowStartMs: number;
        count: number;
        expiresAtMs: number;
      }> = [];

      for (let i = 0; i < refs.length; i += 1) {
        const { rule, ref } = refs[i];
        const snap = snaps[i];
        const data = snap.exists ? snap.data() : undefined;
        const storedStart =
          typeof data?.windowStartMs === "number" ? data.windowStartMs : 0;
        const storedCount = typeof data?.count === "number" ? data.count : 0;
        const activeWindow = storedStart > 0 && now - storedStart < rule.windowMs;

        const nextStart = activeWindow ? storedStart : now;
        const nextCount = activeWindow ? storedCount + 1 : 1;

        if (activeWindow && storedCount >= rule.maxRequests) {
          const retrySec = Math.max(
            1,
            Math.ceil((storedStart + rule.windowMs - now) / 1000)
          );
          if (retrySec > maxRetrySec) {
            maxRetrySec = retrySec;
            blockedMessage = rule.message;
          }
        } else {
          updates.push({
            ref,
            windowStartMs: nextStart,
            count: nextCount,
            expiresAtMs: nextStart + rule.windowMs + 60_000,
          });
        }
      }

      if (maxRetrySec > 0) {
        return {
          allowed: false,
          retryAfterSec: maxRetrySec,
          reason: blockedMessage,
        };
      }

      for (const u of updates) {
        tx.set(u.ref, {
          windowStartMs: u.windowStartMs,
          count: u.count,
          expiresAt: Timestamp.fromMillis(u.expiresAtMs),
          updatedAt: Timestamp.fromMillis(now),
        });
      }

      return { allowed: true, retryAfterSec: 0 };
    });
  } catch (err) {
    if (err instanceof RateLimitUnavailableError) throw err;
    throw new RateLimitUnavailableError();
  }
}

/**
 * Increments a counter ONLY when an action fails (e.g. invalid sky-code guess).
 */
export async function recordFailedSkyCodeLookup(ip: string): Promise<void> {
  try {
    await enforceRules([
      {
        scope: "code_fail_ip",
        identifier: ip,
        maxRequests: 8,
        windowMs: 10 * 60_000,
        message: "Too many invalid code attempts. Please wait a few minutes.",
      },
    ]);
  } catch {
    // Do not mask the original 404 or leak limiter internals; next lookup checks fail-closed.
  }
}

/**
 * Wish submission limits tuned for New Year's Eve shared networks (families/dorms):
 * - 15 wishes per 10 minutes per IP
 * - 30 wishes per minute per sky
 */
export function checkPersistentWishRateLimit(
  ip: string,
  skyId: string
): Promise<RateLimitResult> {
  return enforceRules([
    {
      scope: "wish_ip",
      identifier: ip,
      maxRequests: 15,
      windowMs: 10 * 60_000,
      message: "Too many wishes sent from this network. Please wait a moment and try again.",
    },
    {
      scope: "wish_sky",
      identifier: skyId,
      maxRequests: 30,
      windowMs: 60_000,
      message: "Lots of wishes are arriving right now! Please try again in a moment.",
    },
  ]);
}

/**
 * Sky-code lookup limits preventing automated 4-digit enumeration:
 * - 12 lookups per 5 minutes per IP
 * - 40 lookups per hour per IP
 * - Read-only check against failed-guess bucket (8 misses / 10 min)
 */
export async function checkPersistentCodeLookupRateLimit(
  ip: string
): Promise<RateLimitResult> {
  let db;
  try {
    ({ db } = getFirebaseAdminServices());
  } catch {
    throw new RateLimitUnavailableError();
  }

  // First check whether this IP is already locked out from too many invalid guesses.
  const failRef = db.collection("_rateLimits").doc(hashRateLimitKey("code_fail_ip", ip));
  try {
    const failSnap = await failRef.get();
    if (failSnap.exists) {
      const data = failSnap.data();
      const start = typeof data?.windowStartMs === "number" ? data.windowStartMs : 0;
      const count = typeof data?.count === "number" ? data.count : 0;
      const windowMs = 10 * 60_000;
      const now = Date.now();
      if (start > 0 && now - start < windowMs && count >= 8) {
        return {
          allowed: false,
          retryAfterSec: Math.max(1, Math.ceil((start + windowMs - now) / 1000)),
          reason: "Too many invalid sky code attempts. Please wait a few minutes and try again.",
        };
      }
    }
  } catch {
    throw new RateLimitUnavailableError();
  }

  return enforceRules([
    {
      scope: "code_ip_5m",
      identifier: ip,
      maxRequests: 12,
      windowMs: 5 * 60_000,
      message: "Too many sky code lookups. Please wait a few minutes before trying again.",
    },
    {
      scope: "code_ip_1h",
      identifier: ip,
      maxRequests: 40,
      windowMs: 60 * 60_000,
      message: "Lookup limit reached for this hour. Please try again later.",
    },
  ]);
}

/**
 * Sky creation limit (authenticated users): 5 skies per hour per UID.
 */
export function checkPersistentSkyCreateRateLimit(uid: string): Promise<RateLimitResult> {
  return enforceRules([
    {
      scope: "sky_create_uid",
      identifier: uid,
      maxRequests: 5,
      windowMs: 60 * 60_000,
      message: "You've reached the limit for creating new skies this hour. Please try again later.",
    },
  ]);
}
