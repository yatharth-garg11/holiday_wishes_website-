import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const rootDir = path.resolve(import.meta.dirname, "..");

test("revealWish skips redundant writes for already-lit lanterns and uses atomic transaction for first reveal", () => {
  const repoText = fs.readFileSync(path.join(rootDir, "src/lib/repository.ts"), "utf8");
  const fnStart = repoText.indexOf("export async function revealWish");
  const fnEnd = repoText.indexOf("export async function deleteRocketAndWish");
  assert.ok(fnStart > 0 && fnEnd > fnStart);
  const body = repoText.slice(fnStart, fnEnd);

  assert.match(body, /alreadyLit\?:\s*boolean/);
  assert.match(body, /if\s*\(!options\?\.alreadyLit\)/);
  assert.match(body, /runTransaction\(services\.db/);
  assert.match(body, /if\s*\(!rocketSnap\.exists\(\)\s*\|\|\s*rocketSnap\.data\(\)\?\.lit\s*===\s*true\)\s*\{\s*return;\s*\}/);
  assert.match(body, /tx\.update\(rocketRef/);
  assert.ok(!body.includes("updateDoc("), "revealWish must use tx.update instead of non-atomic updateDoc");

  const skyExp = fs.readFileSync(path.join(rootDir, "src/components/SkyExperience.tsx"), "utf8");
  assert.match(skyExp, /alreadyLit:\s*rocket\.lit/);
});

test("Code lookup rate limiter uses consolidated code_ip doc with legacy migration & fail-closed checks", () => {
  const rateLimitText = fs.readFileSync(path.join(rootDir, "src/lib/server/rateLimit.ts"), "utf8");

  assert.match(rateLimitText, /hashRateLimitKey\("code_ip",\s*ip\)/);
  assert.match(rateLimitText, /hashRateLimitKey\("code_fail_ip",\s*ip\)/);
  assert.match(rateLimitText, /hashRateLimitKey\("code_ip_5m",\s*ip\)/);
  assert.match(rateLimitText, /hashRateLimitKey\("code_ip_1h",\s*ip\)/);
  assert.match(rateLimitText, /const CODE_LIMIT_5M = 12;/);
  assert.match(rateLimitText, /const CODE_LIMIT_1H = 40;/);
  assert.match(rateLimitText, /const CODE_FAIL_LIMIT = 8;/);
  assert.match(rateLimitText, /legacyChecked/);
  assert.match(rateLimitText, /mergeLegacyWindow/);
  assert.match(rateLimitText, /if\s*\(fail\.count >= CODE_FAIL_LIMIT && legacyChecked\)\s*\{\s*return;\s*\}/);
  assert.match(rateLimitText, /throw new RateLimitUnavailableError/);
});

test("upsertUserProfile avoids redundant reads/writes while preserving login refresh & profile updates", () => {
  const adminRepo = fs.readFileSync(path.join(rootDir, "src/lib/adminRepository.ts"), "utf8");
  const fnStart = adminRepo.indexOf("export async function upsertUserProfile");
  const fnEnd = adminRepo.indexOf("export async function checkIsAdmin");
  assert.ok(fnStart > 0 && fnEnd > fnStart);
  const body = adminRepo.slice(fnStart, fnEnd);

  assert.match(body, /PROFILE_LOGIN_REFRESH_MS/);
  assert.match(body, /readProfileSyncMarker/);
  assert.match(body, /writeProfileSyncMarker/);
  assert.match(body, /if\s*\(!fieldsChanged && !loginStale\)/);
  assert.match(body, /dedupe\(`upsertProfile:\$\{user\.uid\}:\$\{email\}:\$\{displayName\}:\$\{photoURL\}`/);
});
