import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// ---------------------------------------------------------------------------
// Static & contract verification of firestore.rules + core security invariants
// ---------------------------------------------------------------------------
const rootDir = path.resolve(import.meta.dirname, "..");
const rulesText = fs.readFileSync(path.join(rootDir, "firestore.rules"), "utf8");

test("Firestore rules separate rockets and wishes collections", () => {
  const rocketsStart = rulesText.indexOf("match /rockets/{rocketId}");
  const wishesStart = rulesText.indexOf("match /wishes/{rocketId}");
  assert.ok(rocketsStart > 0 && wishesStart > rocketsStart);
  const rocketsBlock = rulesText.slice(rocketsStart, wishesStart);
  assert.ok(
    !rocketsBlock.includes("'message'"),
    "Rockets collection must NEVER accept a message field"
  );
});

test("Firestore rules enforce midnight seal using server request.time", () => {
  assert.match(
    rulesText,
    /allow\s+get,\s*list:\s*if\s+isOwner\(resource\.data\.ownerUid\)\s*&&\s*request\.time\s*>=\s*resource\.data\.unlockAt;/
  );
});

test("Firestore rules lock sky unlockAt, timeZone, and ownerUid against owner tampering", () => {
  assert.match(rulesText, /request\.resource\.data\.unlockAt\s*==\s*resource\.data\.unlockAt/);
  assert.match(rulesText, /request\.resource\.data\.ownerUid\s*==\s*resource\.data\.ownerUid/);
  assert.match(rulesText, /request\.resource\.data\.timeZone\s*==\s*resource\.data\.timeZone/);
});

test("Firestore rules verify wishes copy parent sky ownerUid & unlockAt on create", () => {
  assert.match(rulesText, /request\.resource\.data\.ownerUid\s*==\s*getSky\(skyId\)\.ownerUid/);
  assert.match(rulesText, /request\.resource\.data\.unlockAt\s*==\s*getSky\(skyId\)\.unlockAt/);
  assert.match(rulesText, /request\.resource\.data\.message\.size\(\)\s*<=\s*500/);
  assert.match(rulesText, /allow\s+update:\s*if\s+false;/);
});

test("Firestore rules disallow public listing of skies", () => {
  assert.match(
    rulesText,
    /allow\s+list:\s*if\s+isSignedIn\(\)\s*&&\s*resource\.data\.ownerUid\s*==\s*request\.auth\.uid;/
  );
});

test("Firestore rules allow owner deletion & write-only moderation reports", () => {
  assert.match(rulesText, /match\s+\/reports\/\{reportId\}/);
  assert.match(rulesText, /allow\s+read,\s*update,\s*delete:\s*if\s+false;/);
  assert.match(rulesText, /allow\s+delete:\s*if\s+isOwner\(resource\.data\.ownerUid\);/);
});

test("Firestore rules allow 4-digit skyCodes lookup without listing", () => {
  const codesStart = rulesText.indexOf("match /skyCodes/{code}");
  const reportsStart = rulesText.indexOf("match /reports/{reportId}");
  assert.ok(codesStart > 0 && reportsStart > codesStart, "Expected /skyCodes/{code} block");
  const codesBlock = rulesText.slice(codesStart, reportsStart);
  assert.match(codesBlock, /allow\s+get:\s*if\s+code\.matches\('\^\[0-9\]\{4\}\$'\);/);
  assert.match(codesBlock, /allow\s+list:\s*if\s+false;/);
  assert.match(codesBlock, /allow\s+update:\s*if\s+false;/);
  assert.match(codesBlock, /allow\s+delete:\s*if\s+isOwner\(resource\.data\.ownerUid\);/);
});

test("Firestore rules enforce default deny catch-all", () => {
  assert.match(rulesText, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
});
