import assert from "node:assert/strict";
import test from "node:test";

// Node 24 supports native TypeScript stripping for pure modules.
import { getMidnightUtcMs, getCountdownParts, isValidTimeZone } from "../src/lib/time.ts";

test("getMidnightUtcMs computes exact Jan 1 00:00:00 UTC across time zones", () => {
  // India IST is UTC+5:30 -> 2027-01-01 00:00 IST === 2026-12-31 18:30:00Z
  assert.equal(
    new Date(getMidnightUtcMs(2027, "Asia/Kolkata")).toISOString(),
    "2026-12-31T18:30:00.000Z"
  );

  // US Eastern EST in Jan is UTC-5 -> 2027-01-01 00:00 EST === 2027-01-01 05:00:00Z
  assert.equal(
    new Date(getMidnightUtcMs(2027, "America/New_York")).toISOString(),
    "2027-01-01T05:00:00.000Z"
  );

  // UTC -> exact midnight
  assert.equal(
    new Date(getMidnightUtcMs(2027, "UTC")).toISOString(),
    "2027-01-01T00:00:00.000Z"
  );

  // Tokyo JST is UTC+9 -> 2026-12-31 15:00:00Z
  assert.equal(
    new Date(getMidnightUtcMs(2027, "Asia/Tokyo")).toISOString(),
    "2026-12-31T15:00:00.000Z"
  );

  // Auckland NZDT in Jan is UTC+13 -> 2026-12-31 11:00:00Z
  assert.equal(
    new Date(getMidnightUtcMs(2027, "Pacific/Auckland")).toISOString(),
    "2026-12-31T11:00:00.000Z"
  );
});

test("isValidTimeZone validates IANA names safely", () => {
  assert.equal(isValidTimeZone("Asia/Kolkata"), true);
  assert.equal(isValidTimeZone("America/New_York"), true);
  assert.equal(isValidTimeZone("Not/A_Zone"), false);
  assert.equal(isValidTimeZone(""), false);
});

test("getCountdownParts unlocks precisely at midnight", () => {
  const unlock = Date.UTC(2026, 11, 31, 18, 30, 0);
  const before = getCountdownParts(unlock, unlock - 90_000);
  assert.equal(before.isUnlocked, false);
  assert.equal(before.minutes, 1);
  assert.equal(before.seconds, 30);

  const exact = getCountdownParts(unlock, unlock);
  assert.equal(exact.isUnlocked, true);
  assert.equal(exact.totalMs, 0);

  const after = getCountdownParts(unlock, unlock + 5_000);
  assert.equal(after.isUnlocked, true);
});
