export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isUnlocked: boolean;
  totalMs: number;
}

/**
 * Returns the UTC epoch ms for Jan 1, 00:00:00 of `targetYear` in the given IANA `timeZone`.
 * Works reliably in browsers and Node without external date libraries.
 */
export function getMidnightUtcMs(targetYear: number, timeZone: string): number {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : "UTC";
  // Start with UTC midnight of targetYear-01-01 as an initial guess.
  const utcGuess = Date.UTC(targetYear, 0, 1, 0, 0, 0, 0);

  const getOffsetMs = (instantMs: number): number => {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTz,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const parts = formatter.formatToParts(new Date(instantMs));
    const map: Record<string, number> = {};
    for (const part of parts) {
      if (part.type !== "literal") {
        map[part.type] = Number(part.value);
      }
    }
    // Guard against hour === 24 in some ICU implementations.
    const hour = map.hour === 24 ? 0 : map.hour;
    const zonedAsUtc = Date.UTC(
      map.year,
      map.month - 1,
      map.day,
      hour,
      map.minute,
      map.second,
      0
    );
    return zonedAsUtc - instantMs;
  };

  // Two-pass adjustment handles DST transitions precisely.
  const firstPass = utcGuess - getOffsetMs(utcGuess);
  const secondPass = utcGuess - getOffsetMs(firstPass);
  return secondPass;
}

/**
 * Picks the next upcoming New Year year in the owner's timezone.
 * Example: On Dec 25, 2026 in Asia/Kolkata -> returns 2027.
 */
export function getNextNewYear(timeZone: string, nowMs = Date.now()): number {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : "UTC";
  const yearStr = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    year: "numeric",
  }).format(new Date(nowMs));
  return Number(yearStr) + 1;
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || typeof timeZone !== "string" || timeZone.length > 64) {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function detectBrowserTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidTimeZone(tz) ? tz : "UTC";
  } catch {
    return "UTC";
  }
}

export function getCountdownParts(unlockAtMs: number, nowMs: number): CountdownParts {
  const diff = unlockAtMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isUnlocked: true, totalMs: 0 };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isUnlocked: false, totalMs: diff };
}

export function formatTimeZoneShort(timeZone: string, referenceMs: number): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "short",
    }).formatToParts(new Date(referenceMs));
    return parts.find((p) => p.type === "timeZoneName")?.value ?? timeZone;
  } catch {
    return timeZone;
  }
}

export function formatUnlockDateLabel(unlockAtMs: number, timeZone: string): string {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : "UTC";
  try {
    const datePart = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTz,
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(new Date(unlockAtMs));
    if (safeTz === "Asia/Kolkata") {
      return `${datePart}, at 12:00 AM IST (UTC+5:30)`;
    }
    const tzShort = formatTimeZoneShort(safeTz, unlockAtMs);
    return `${datePart} · 12:00 AM ${tzShort}`;
  } catch {
    return "January 1, 2027, at 12:00 AM IST (UTC+5:30)";
  }
}

export function formatRelativeTime(timestampMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}
