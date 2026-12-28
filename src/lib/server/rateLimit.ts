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

const CODE_WINDOW_5M_MS = 5 * 60_000;
const CODE_LIMIT_5M = 12;
const CODE_WINDOW_1H_MS = 60 * 60_000;
const CODE_LIMIT_1H = 40;
const CODE_FAIL_WINDOW_MS = 10 * 60_000;
const CODE_FAIL_LIMIT = 8;

interface ActiveWindowState {
  startMs: number;
  count: number;
}

function readActiveWindow(
  data: FirebaseFirestore.DocumentData | undefined,
  startField: string,
  countField: string,
  windowMs: number,
  now: number
): ActiveWindowState {
  const start = data?.[startField];
  const count = data?.[countField];
  if (
    typeof start === "number" &&
    Number.isFinite(start) &&
    typeof count === "number" &&
    Number.isFinite(count) &&
    start > 0 &&
    count > 0 &&
    now - start < windowMs
  ) {
    return { startMs: start, count };
  }
  return { startMs: 0, count: 0 };
}

function mergeLegacyWindow(
  current: ActiveWindowState,
  legacyData: FirebaseFirestore.DocumentData | undefined,
  windowMs: number,
  now: number
): ActiveWindowState {
  const legacy = readActiveWindow(legacyData, "windowStartMs", "count", windowMs, now);
  if (legacy.count === 0) return current;
  if (current.count === 0) return legacy;
  // Preserve the strictest active count and latest start so no active limit/lockout is weakened.
  return {
    startMs: Math.max(current.startMs, legacy.startMs),
    count: Math.max(current.count, legacy.count),
  };
}

function remainingSeconds(startMs: number, windowMs: number, now: number): number {
  return Math.max(1, Math.ceil((startMs + windowMs - now) / 1000));
}

function computeCodeDocExpiresAtMs(
  w5: ActiveWindowState,
  w1h: ActiveWindowState,
  fail: ActiveWindowState,
  now: number
): number {
  const maxEnd = Math.max(
    now,
    w5.count > 0 ? w5.startMs + CODE_WINDOW_5M_MS : 0,
    w1h.count > 0 ? w1h.startMs + CODE_WINDOW_1H_MS : 0,
    fail.count > 0 ? fail.startMs + CODE_FAIL_WINDOW_MS : 0
  );
  return maxEnd + 60_000;
}

function getCodeRateLimitRefs(db: FirebaseFirestore.Firestore, ip: string) {
  const col = db.collection("_rateLimits");
  return {
    consolidatedRef: col.doc(hashRateLimitKey("code_ip", ip)),
    legacyFailRef: col.doc(hashRateLimitKey("code_fail_ip", ip)),
    legacy5mRef: col.doc(hashRateLimitKey("code_ip_5m", ip)),
    legacy1hRef: col.doc(hashRateLimitKey("code_ip_1h", ip)),
  };
}

/**
 * Increments the invalid sky-code guess counter inside the consolidated per-IP document
 * (`_rateLimits/code_ip_<hash>`), preserving existing lookup counters and checking
 * legacy documents once if not yet migrated.
 */
export async function recordFailedSkyCodeLookup(ip: string): Promise<void> {
  let db;
  try {
    ({ db } = getFirebaseAdminServices());
  } catch {
    return;
  }

  const now = Date.now();
  const { consolidatedRef, legacyFailRef, legacy5mRef, legacy1hRef } =
    getCodeRateLimitRefs(db, ip);

  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(consolidatedRef);
      const data = snap.exists ? snap.data() : undefined;
      const legacyChecked = data?.legacyChecked === true;

      let w5 = readActiveWindow(data, "w5StartMs", "w5Count", CODE_WINDOW_5M_MS, now);
      let w1h = readActiveWindow(data, "w1hStartMs", "w1hCount", CODE_WINDOW_1H_MS, now);
      let fail = readActiveWindow(data, "failStartMs", "failCount", CODE_FAIL_WINDOW_MS, now);

      if (!legacyChecked) {
        const [legacyFailSnap, legacy5mSnap, legacy1hSnap] = await Promise.all([
          tx.get(legacyFailRef),
          tx.get(legacy5mRef),
          tx.get(legacy1hRef),
        ]);
        fail = mergeLegacyWindow(
          fail,
          legacyFailSnap.exists ? legacyFailSnap.data() : undefined,
          CODE_FAIL_WINDOW_MS,
          now
        );
        w5 = mergeLegacyWindow(
          w5,
          legacy5mSnap.exists ? legacy5mSnap.data() : undefined,
          CODE_WINDOW_5M_MS,
          now
        );
        w1h = mergeLegacyWindow(
          w1h,
          legacy1hSnap.exists ? legacy1hSnap.data() : undefined,
          CODE_WINDOW_1H_MS,
          now
        );
      }

      const nextFail: ActiveWindowState =
        fail.count >= CODE_FAIL_LIMIT
          ? fail
          : fail.count > 0
            ? { startMs: fail.startMs, count: fail.count + 1 }
            : { startMs: now, count: 1 };

      // No redundant write needed once already capped at the lockout threshold.
      if (fail.count >= CODE_FAIL_LIMIT && legacyChecked) {
        return;
      }

      tx.set(consolidatedRef, {
        w5StartMs: w5.startMs,
        w5Count: w5.count,
        w1hStartMs: w1h.startMs,
        w1hCount: w1h.count,
        failStartMs: nextFail.startMs,
        failCount: nextFail.count,
        legacyChecked: true,
        expiresAt: Timestamp.fromMillis(
          computeCodeDocExpiresAtMs(w5, w1h, nextFail, now)
        ),
        updatedAt: Timestamp.fromMillis(now),
      });
    },
    { maxAttempts: 8 }
  );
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
 * Consolidated sky-code lookup limits preventing automated 4-digit enumeration
 * using ONE Firestore document per hashed IP (`_rateLimits/code_ip_<hash>`):
 * - 12 lookups per 5 minutes per IP
 * - 40 lookups per hour per IP
 * - Lockout after 8 invalid guesses within 10 minutes
 *
 * Backward compatible: if the consolidated doc has not yet been checked against legacy
 * `code_fail_ip_*`, `code_ip_5m_*`, and `code_ip_1h_*` docs, it merges any active legacy
 * counters inside the same atomic transaction so active limits are never weakened.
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

  const now = Date.now();
  const { consolidatedRef, legacyFailRef, legacy5mRef, legacy1hRef } =
    getCodeRateLimitRefs(db, ip);

  try {
    return await db.runTransaction(async (tx) => {
      const snap = await tx.get(consolidatedRef);
      const data = snap.exists ? snap.data() : undefined;
      const legacyChecked = data?.legacyChecked === true;

      let w5 = readActiveWindow(data, "w5StartMs", "w5Count", CODE_WINDOW_5M_MS, now);
      let w1h = readActiveWindow(data, "w1hStartMs", "w1hCount", CODE_WINDOW_1H_MS, now);
      let fail = readActiveWindow(data, "failStartMs", "failCount", CODE_FAIL_WINDOW_MS, now);

      if (!legacyChecked) {
        const [legacyFailSnap, legacy5mSnap, legacy1hSnap] = await Promise.all([
          tx.get(legacyFailRef),
          tx.get(legacy5mRef),
          tx.get(legacy1hRef),
        ]);
        fail = mergeLegacyWindow(
          fail,
          legacyFailSnap.exists ? legacyFailSnap.data() : undefined,
          CODE_FAIL_WINDOW_MS,
          now
        );
        w5 = mergeLegacyWindow(
          w5,
          legacy5mSnap.exists ? legacy5mSnap.data() : undefined,
          CODE_WINDOW_5M_MS,
          now
        );
        w1h = mergeLegacyWindow(
          w1h,
          legacy1hSnap.exists ? legacy1hSnap.data() : undefined,
          CODE_WINDOW_1H_MS,
          now
        );
      }

      let maxRetrySec = 0;
      let blockedMessage = "";

      if (fail.count >= CODE_FAIL_LIMIT) {
        const retrySec = remainingSeconds(fail.startMs, CODE_FAIL_WINDOW_MS, now);
        if (retrySec > maxRetrySec) {
          maxRetrySec = retrySec;
          blockedMessage =
            "Too many invalid sky code attempts. Please wait a few minutes and try again.";
        }
      }
      if (w5.count >= CODE_LIMIT_5M) {
        const retrySec = remainingSeconds(w5.startMs, CODE_WINDOW_5M_MS, now);
        if (retrySec > maxRetrySec) {
          maxRetrySec = retrySec;
          blockedMessage =
            "Too many sky code lookups. Please wait a few minutes before trying again.";
        }
      }
      if (w1h.count >= CODE_LIMIT_1H) {
        const retrySec = remainingSeconds(w1h.startMs, CODE_WINDOW_1H_MS, now);
        if (retrySec > maxRetrySec) {
          maxRetrySec = retrySec;
          blockedMessage = "Lookup limit reached for this hour. Please try again later.";
        }
      }

      if (maxRetrySec > 0) {
        return {
          allowed: false,
          retryAfterSec: maxRetrySec,
          reason: blockedMessage,
        };
      }

      const nextW5: ActiveWindowState =
        w5.count > 0 ? { startMs: w5.startMs, count: w5.count + 1 } : { startMs: now, count: 1 };
      const nextW1h: ActiveWindowState =
        w1h.count > 0 ? { startMs: w1h.startMs, count: w1h.count + 1 } : { startMs: now, count: 1 };

      tx.set(consolidatedRef, {
        w5StartMs: nextW5.startMs,
        w5Count: nextW5.count,
        w1hStartMs: nextW1h.startMs,
        w1hCount: nextW1h.count,
        failStartMs: fail.startMs,
        failCount: fail.count,
        legacyChecked: true,
        expiresAt: Timestamp.fromMillis(
          computeCodeDocExpiresAtMs(nextW5, nextW1h, fail, now)
        ),
        updatedAt: Timestamp.fromMillis(now),
      });

      return { allowed: true, retryAfterSec: 0 };
    },
    { maxAttempts: 12 }
  );
  } catch (err) {
    if (err instanceof RateLimitUnavailableError) throw err;
    throw new RateLimitUnavailableError();
  }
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
