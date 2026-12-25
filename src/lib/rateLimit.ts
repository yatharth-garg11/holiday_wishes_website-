import { CLIENT_POST_COOLDOWN_MS } from "./constants";

interface Bucket {
  timestamps: number[];
}

const ipBuckets = new Map<string, Bucket>();
const skyBuckets = new Map<string, Bucket>();

const IP_WINDOW_MS = 10 * 60_000; // 10 min
const IP_MAX_POSTS = 5;
const SKY_WINDOW_MS = 60_000; // 1 min
const SKY_MAX_POSTS = 15;

function prune(bucket: Bucket, windowMs: number, now: number): void {
  const cutoff = now - windowMs;
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
}

/**
 * In-memory sliding-window rate limiter for single-instance / Edge-adjacent Next.js servers.
 * For multi-region production, back this with Upstash Redis / Cloud Firestore Admin counters.
 */
export function checkServerWishRateLimit(ip: string, skyId: string): {
  allowed: boolean;
  retryAfterSec: number;
  reason?: string;
} {
  const now = Date.now();

  let ipBucket = ipBuckets.get(ip);
  if (!ipBucket) {
    ipBucket = { timestamps: [] };
    ipBuckets.set(ip, ipBucket);
  }
  prune(ipBucket, IP_WINDOW_MS, now);
  if (ipBucket.timestamps.length >= IP_MAX_POSTS) {
    const oldest = ipBucket.timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + IP_WINDOW_MS - now) / 1000));
    return {
      allowed: false,
      retryAfterSec,
      reason: `Please wait ${retryAfterSec}s before sending another firework.`,
    };
  }

  let skyBucket = skyBuckets.get(skyId);
  if (!skyBucket) {
    skyBucket = { timestamps: [] };
    skyBuckets.set(skyId, skyBucket);
  }
  prune(skyBucket, SKY_WINDOW_MS, now);
  if (skyBucket.timestamps.length >= SKY_MAX_POSTS) {
    const oldest = skyBucket.timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + SKY_WINDOW_MS - now) / 1000));
    return {
      allowed: false,
      retryAfterSec,
      reason: "Lots of wishes arriving right now! Try again in a moment.",
    };
  }

  // Light opportunistic cleanup so maps stay bounded.
  if (ipBuckets.size > 5_000) {
    for (const [k, v] of ipBuckets) {
      prune(v, IP_WINDOW_MS, now);
      if (v.timestamps.length === 0) ipBuckets.delete(k);
    }
  }
  if (skyBuckets.size > 2_000) {
    for (const [k, v] of skyBuckets) {
      prune(v, SKY_WINDOW_MS, now);
      if (v.timestamps.length === 0) skyBuckets.delete(k);
    }
  }

  ipBucket.timestamps.push(now);
  skyBucket.timestamps.push(now);
  return { allowed: true, retryAfterSec: 0 };
}

const CLIENT_KEY_PREFIX = "mw_last_post_";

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
