import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// ---------------------------------------------------------------------------
// Static & security-contract verification of firestore.rules + server APIs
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

test("Firestore rules enforce midnight seal using server request.time and email verification", () => {
  assert.match(
    rulesText,
    /allow\s+get,\s*list:\s*if\s+isVerifiedOwner\(resource\.data\.ownerUid\)\s*&&\s*request\.time\s*>=\s*resource\.data\.unlockAt;/
  );
});

test("Firestore rules lock sky unlockAt, timeZone, active, and ownerUid against owner tampering", () => {
  assert.match(rulesText, /request\.resource\.data\.unlockAt\s*==\s*resource\.data\.unlockAt/);
  assert.match(rulesText, /request\.resource\.data\.ownerUid\s*==\s*resource\.data\.ownerUid/);
  assert.match(rulesText, /request\.resource\.data\.timeZone\s*==\s*resource\.data\.timeZone/);
  assert.match(rulesText, /request\.resource\.data\.active\s*==\s*resource\.data\.active/);
});

test("Firestore rules block direct client creation of skies, rockets, wishes, and skyCodes", () => {
  const skiesStart = rulesText.indexOf("match /skies/{skyId}");
  const rocketsStart = rulesText.indexOf("match /rockets/{rocketId}");
  const wishesStart = rulesText.indexOf("match /wishes/{rocketId}");
  const codesStart = rulesText.indexOf("match /skyCodes/{code}");
  const rateLimitsStart = rulesText.indexOf("match /_rateLimits/{docId}");
  const reportsStart = rulesText.indexOf("match /reports/{reportId}");

  const skiesBlock = rulesText.slice(skiesStart, rocketsStart);
  const rocketsBlock = rulesText.slice(rocketsStart, wishesStart);
  const wishesBlock = rulesText.slice(wishesStart, codesStart);
  const codesBlock = rulesText.slice(codesStart, rateLimitsStart);
  const rateLimitsBlock = rulesText.slice(rateLimitsStart, reportsStart);

  assert.match(skiesBlock, /allow\s+create,\s*delete:\s*if\s+false;/);
  assert.match(rocketsBlock, /allow\s+create:\s*if\s+false;/);
  assert.match(wishesBlock, /allow\s+create:\s*if\s+false;/);
  assert.match(wishesBlock, /allow\s+update:\s*if\s+false;/);
  assert.match(codesBlock, /allow\s+get,\s*list,\s*create,\s*update,\s*delete:\s*if\s+false;/);
  assert.match(rateLimitsBlock, /allow\s+read,\s*write:\s*if\s+false;/);
});

test("Firestore rules disallow public listing of skies", () => {
  assert.match(
    rulesText,
    /allow\s+list:\s*if\s+isVerifiedOwner\(resource\.data\.ownerUid\);/
  );
});

test("Firestore rules allow verified owner deletion of individual wishes & write-only reports", () => {
  assert.match(rulesText, /match\s+\/reports\/\{reportId\}/);
  assert.match(rulesText, /allow\s+read,\s*update,\s*delete:\s*if\s+false;/);
  assert.match(rulesText, /allow\s+delete:\s*if\s+isVerifiedOwner\(resource\.data\.ownerUid\);/);
});

test("Firestore rules lock /admins collection against client tampering and listing", () => {
  const adminsStart = rulesText.indexOf("match /admins/{uid}");
  const usersStart = rulesText.indexOf("match /users/{uid}");
  assert.ok(adminsStart > 0 && usersStart > adminsStart, "Expected /admins/{uid} block");
  const adminsBlock = rulesText.slice(adminsStart, usersStart);
  assert.match(adminsBlock, /allow\s+get:\s*if\s+isVerifiedOwner\(uid\);/);
  assert.match(adminsBlock, /allow\s+list,\s*create,\s*update,\s*delete:\s*if\s+false;/);
});

test("Firestore rules restrict /users listing to admins and prevent createdAt tampering", () => {
  const usersStart = rulesText.indexOf("match /users/{uid}");
  const cgStart = rulesText.indexOf("match /{path=**}/rockets/{rocketId}");
  assert.ok(usersStart > 0 && cgStart > usersStart, "Expected /users/{uid} block");
  const usersBlock = rulesText.slice(usersStart, cgStart);
  assert.match(usersBlock, /allow\s+list:\s*if\s+isAdmin\(\);/);
  assert.match(usersBlock, /allow\s+get:\s*if\s+isVerifiedOwner\(uid\)\s*\|\|\s*isAdmin\(\);/);
  assert.match(usersBlock, /allow\s+create:\s*if\s+isVerifiedNonAnonymousUser\(\)/);
  assert.match(usersBlock, /allow\s+update:\s*if\s+isVerifiedOwner\(uid\)/);
  assert.match(usersBlock, /request\.resource\.data\.createdAt\s*==\s*resource\.data\.createdAt/);
});

test("Firestore rules enforce email verification for password users without breaking Google", () => {
  assert.match(
    rulesText,
    /function\s+isEmailVerifiedIfPassword\(\)\s*\{\s*return\s+isSignedIn\(\)\s*&&\s*\(\s*request\.auth\.token\.firebase\.sign_in_provider\s*!=\s*'password'\s*\|\|\s*request\.auth\.token\.email_verified\s*==\s*true\s*\);\s*\}/
  );
  assert.match(
    rulesText,
    /function\s+isAdmin\(\)\s*\{\s*return\s+isSignedIn\(\)\s*&&\s*isEmailVerifiedIfPassword\(\)\s*&&\s*exists\(/
  );
});

test("Admin page removes public sign-up and enforces verified owner login", () => {
  const authCardText = fs.readFileSync(path.join(rootDir, "src/components/AuthCard.tsx"), "utf8");
  const adminPageText = fs.readFileSync(path.join(rootDir, "src/app/admin/page.tsx"), "utf8");

  assert.match(adminPageText, /<AuthCard[\s\S]*?variant="admin"/);
  assert.match(adminPageText, /if\s*\(!verified\)\s*\{\s*authInitializedUidRef\.current\s*=\s*null;\s*setIsAdmin\(null\);\s*return;\s*\}/);
  assert.match(authCardText, /\{isTabMode\s*&&\s*!isAdmin\s*&&\s*\(/);
  assert.match(authCardText, /\{mode\s*===\s*"signup"\s*&&\s*!isAdmin\s*&&\s*\(/);
  assert.match(authCardText, /\{mode\s*===\s*"link-password-to-google"\s*&&\s*!isAdmin\s*&&\s*\(/);
});

test("Account linking checks email ownership, verification, and preserves UIDs", () => {
  const authLibText = fs.readFileSync(path.join(rootDir, "src/lib/auth.ts"), "utf8");
  assert.match(authLibText, /if\s*\(!googleResult\.user\.emailVerified\)/);
  assert.match(authLibText, /await\s+signOut\(services\.auth\)/);
  assert.match(authLibText, /params\.pendingCredential\.providerId\s*!==\s*"google\.com"/);
  assert.match(authLibText, /linkWithCredential\(/);
});

test("Firestore rules enforce admin-only collectionGroup moderation for rockets & wishes", () => {
  const cgRocketsStart = rulesText.indexOf("match /{path=**}/rockets/{rocketId}");
  const cgWishesStart = rulesText.indexOf("match /{path=**}/wishes/{rocketId}");
  const catchAllStart = rulesText.indexOf("match /{document=**}");
  assert.ok(cgRocketsStart > 0 && cgWishesStart > cgRocketsStart && catchAllStart > cgWishesStart);

  const cgRocketsBlock = rulesText.slice(cgRocketsStart, cgWishesStart);
  assert.match(cgRocketsBlock, /allow\s+get,\s*list,\s*delete:\s*if\s+isAdmin\(\);/);

  const cgWishesBlock = rulesText.slice(cgWishesStart, catchAllStart);
  assert.match(cgWishesBlock, /allow\s+get,\s*list,\s*delete:\s*if\s+isAdmin\(\);/);
});

test("Server-side APIs enforce persistent fail-closed rate limits, atomic writes, and ownership", () => {
  const wishApi = fs.readFileSync(path.join(rootDir, "src/app/api/wishes/route.ts"), "utf8");
  assert.match(wishApi, /checkPersistentWishRateLimit/);
  assert.match(wishApi, /RateLimitUnavailableError/);
  assert.match(wishApi, /status:\s*503/);
  assert.match(wishApi, /db\.runTransaction/);
  assert.match(wishApi, /skyData\.active\s*!==\s*true/);
  assert.match(wishApi, /WISHES_CLOSED_MESSAGE/);
  assert.match(wishApi, /tx\.create\(rocketRef/);
  assert.match(wishApi, /tx\.create\(wishRef/);

  const skyApi = fs.readFileSync(path.join(rootDir, "src/app/api/skies/route.ts"), "utf8");
  assert.match(skyApi, /verifyAuthenticatedRequest/);
  assert.match(skyApi, /checkPersistentSkyCreateRateLimit/);
  assert.match(skyApi, /db\.runTransaction/);
  assert.match(skyApi, /tx\.get\(codeRef\)/);

  const deleteApi = fs.readFileSync(path.join(rootDir, "src/app/api/skies/[skyId]/route.ts"), "utf8");
  assert.match(deleteApi, /verifyAuthenticatedRequest/);
  assert.match(deleteApi, /skyData\.ownerUid\s*!==\s*decoded\.uid/);
  assert.match(deleteApi, /update\(\{\s*active:\s*false\s*\}\)/);
  assert.match(deleteApi, /deleteCollectionInChunks\(skyRef\.collection\("rockets"\)\)/);
  assert.match(deleteApi, /deleteCollectionInChunks\(skyRef\.collection\("wishes"\)\)/);
  assert.match(deleteApi, /deleteReportsForSky/);
  assert.match(deleteApi, /codeSnap\.data\(\)\?\.skyId\s*===\s*parsedId\.data/);

  const resolveApi = fs.readFileSync(path.join(rootDir, "src/app/api/sky-codes/resolve/route.ts"), "utf8");
  assert.match(resolveApi, /checkPersistentCodeLookupRateLimit/);
  assert.match(resolveApi, /recordFailedSkyCodeLookup/);
  assert.ok(!resolveApi.includes("ownerUid:"), "Resolve endpoint must NEVER return ownerUid");
  assert.match(resolveApi, /return NextResponse\.json\(\{\s*ok:\s*true,\s*skyId\s*\}\)/);
});

test("Persistent rate limiter hashes keys and fails closed without silent bypass", () => {
  const rateLimitText = fs.readFileSync(path.join(rootDir, "src/lib/server/rateLimit.ts"), "utf8");
  assert.match(rateLimitText, /createHash\("sha256"\)/);
  assert.match(rateLimitText, /db\.runTransaction/);
  assert.match(rateLimitText, /throw new RateLimitUnavailableError/);
  assert.match(rateLimitText, /_rateLimits/);
});

test("Incremental rocket sync reads public metadata only and never queries private wishes", () => {
  const repoText = fs.readFileSync(path.join(rootDir, "src/lib/repository.ts"), "utf8");
  const fnStart = repoText.indexOf("export async function fetchNewRocketsSince");
  const fnEnd = repoText.indexOf("export async function submitWish");
  assert.ok(fnStart > 0 && fnEnd > fnStart, "Expected fetchNewRocketsSince in repository.ts");

  const fnBody = repoText.slice(fnStart, fnEnd);
  assert.match(fnBody, /"rockets"/);
  assert.ok(!fnBody.includes('"wishes"'), "Incremental sync must NEVER query private wishes");
  assert.match(fnBody, /where\("createdAt",\s*">"/);
  assert.match(fnBody, /limit\(240\)/);
});

test("Firestore rules enforce default deny catch-all", () => {
  assert.match(rulesText, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
});
