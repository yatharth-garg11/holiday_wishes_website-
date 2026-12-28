/**
 * End-to-end integration tests for Midnight Wishes running STRICTLY against the
 * local Firebase Authentication and Firestore Emulators with an isolated `demo-*` project.
 *
 * Usage:
 *   firebase emulators:exec --only auth,firestore --project demo-midnight-wishes "node scripts/test-emulator-e2e.mjs"
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import path from "node:path";
import { initializeApp as initAdminApp, getApps as getAdminApps } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { FieldValue, Timestamp, getFirestore as getAdminFirestore } from "firebase-admin/firestore";
import { initializeApp as initClientApp, deleteApp as deleteClientApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth as getClientAuth,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  addDoc,
  collection,
  collectionGroup,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore as getClientFirestore,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp as ClientTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

const PROJECT_ID = "demo-midnight-wishes";
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST || "";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "";
const NEXT_PORT = 3005;
const BASE_URL = `http://127.0.0.1:${NEXT_PORT}`;
const TEST_RATE_LIMIT_SALT = "isolated-e2e-test-salt";

function testRateLimitDocId(scope, identifier) {
  const digest = crypto
    .createHash("sha256")
    .update(`${TEST_RATE_LIMIT_SALT}:${scope}:${identifier}`)
    .digest("hex")
    .slice(0, 32);
  return `${scope}_${digest}`;
}

// Hard safety guard: abort immediately if not strictly connected to local emulators.
if (!FIRESTORE_HOST || !AUTH_HOST) {
  console.error(
    "ABORT: FIRESTORE_EMULATOR_HOST and FIREBASE_AUTH_EMULATOR_HOST must both be set. Refusing to run outside Firebase Emulators."
  );
  process.exit(1);
}
if (!FIRESTORE_HOST.startsWith("127.0.0.1:") && !FIRESTORE_HOST.startsWith("localhost:")) {
  console.error(`ABORT: FIRESTORE_EMULATOR_HOST (${FIRESTORE_HOST}) is not local.`);
  process.exit(1);
}
if (!AUTH_HOST.startsWith("127.0.0.1:") && !AUTH_HOST.startsWith("localhost:")) {
  console.error(`ABORT: FIREBASE_AUTH_EMULATOR_HOST (${AUTH_HOST}) is not local.`);
  process.exit(1);
}

const results = [];
let failedCount = 0;

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, status: "PASS" });
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failedCount += 1;
    const message = err instanceof Error ? err.stack || err.message : String(err);
    results.push({ name, status: "FAIL", message });
    console.error(`  FAIL  ${name}\n        ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function apiJson(urlPath, { method = "GET", body, token, ip } = {}) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  if (ip) headers["x-forwarded-for"] = ip;

  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, headers: res.headers, data };
}

async function assertPermissionDenied(promise, label) {
  let failed = false;
  try {
    await promise;
  } catch (err) {
    const code = err?.code || "";
    const msg = String(err?.message || err);
    if (code === "permission-denied" || /permission/i.test(msg)) {
      failed = true;
    } else {
      throw new Error(`${label}: expected permission-denied, got ${code}: ${msg}`);
    }
  }
  assert.equal(failed, true, `${label}: expected Firestore permission-denied, but operation succeeded`);
}

function createIsolatedClient(name) {
  const app = initClientApp(
    {
      apiKey: "demo-api-key-not-real",
      authDomain: `${PROJECT_ID}.firebaseapp.com`,
      projectId: PROJECT_ID,
      appId: "1:000000000000:web:demo",
    },
    name
  );
  const auth = getClientAuth(app);
  const db = getClientFirestore(app);
  const [authHostName, authPort] = AUTH_HOST.split(":");
  const [fsHostName, fsPort] = FIRESTORE_HOST.split(":");
  connectAuthEmulator(auth, `http://${authHostName}:${authPort}`, { disableWarnings: true });
  connectFirestoreEmulator(db, fsHostName, Number(fsPort));
  return { app, auth, db };
}

async function createTestUser(client, adminAuth, { email, password, verified }) {
  const cred = await createUserWithEmailAndPassword(client.auth, email, password);
  if (verified) {
    await adminAuth.updateUser(cred.user.uid, { emailVerified: true });
    await client.auth.signOut();
    const refreshed = await signInWithEmailAndPassword(client.auth, email, password);
    const token = await refreshed.user.getIdToken(true);
    return { uid: refreshed.user.uid, token, email };
  }
  const token = await cred.user.getIdToken(true);
  return { uid: cred.user.uid, token, email };
}

async function waitForServer(timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Isolated Next.js server did not start at ${BASE_URL} within ${timeoutMs}ms`);
}

function startIsolatedNextServer() {
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const childEnv = {
    ...process.env,
    NODE_ENV: "production",
    GCLOUD_PROJECT: PROJECT_ID,
    FIREBASE_ADMIN_PROJECT_ID: PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: PROJECT_ID,
    NEXT_PUBLIC_USE_FIREBASE_EMULATOR: "true",
    FIRESTORE_EMULATOR_HOST: FIRESTORE_HOST,
    FIREBASE_AUTH_EMULATOR_HOST: AUTH_HOST,
    FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: "",
    FIREBASE_ADMIN_CLIENT_EMAIL: "",
    FIREBASE_ADMIN_PRIVATE_KEY: "",
    RATE_LIMIT_HASH_SALT: TEST_RATE_LIMIT_SALT,
  };
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(NEXT_PORT), "-H", "127.0.0.1"], {
    env: childEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stdout.on("data", (d) => {
    logs += d.toString();
  });
  child.stderr.on("data", (d) => {
    logs += d.toString();
  });
  return { child, getLogs: () => logs };
}

async function runAuditOrphans() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(process.cwd(), "scripts", "audit-orphans.mjs")], {
      env: {
        ...process.env,
        FIRESTORE_EMULATOR_HOST: FIRESTORE_HOST,
        FIREBASE_ADMIN_PROJECT_ID: PROJECT_ID,
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: PROJECT_ID,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(`audit-orphans failed (${code}): ${err}`));
      else resolve(JSON.parse(out));
    });
  });
}

async function main() {
  console.log(`\nStarting isolated Midnight Wishes E2E tests`);
  console.log(`  Project:   ${PROJECT_ID}`);
  console.log(`  Auth Emu:  ${AUTH_HOST}`);
  console.log(`  FS Emu:    ${FIRESTORE_HOST}\n`);

  const server = startIsolatedNextServer();
  const clients = [];

  try {
    await waitForServer();
    console.log(`Isolated Next.js server ready at ${BASE_URL}\n`);

    const adminApp = getAdminApps().length
      ? getAdminApps()[0]
      : initAdminApp({ projectId: PROJECT_ID });
    const adminAuth = getAdminAuth(adminApp);
    const adminDb = getAdminFirestore(adminApp);

    const clientA = createIsolatedClient("owner-a");
    const clientB = createIsolatedClient("owner-b");
    const clientC = createIsolatedClient("unverified-c");
    const clientD = createIsolatedClient("burst-d");
    const clientAdmin = createIsolatedClient("admin-u");
    const clientAnon = createIsolatedClient("anon-u");
    clients.push(clientA, clientB, clientC, clientD, clientAdmin, clientAnon);

    const ownerA = await createTestUser(clientA, adminAuth, {
      email: "ownera@example.test",
      password: "StrongPassword123!",
      verified: true,
    });
    const ownerB = await createTestUser(clientB, adminAuth, {
      email: "ownerb@example.test",
      password: "StrongPassword123!",
      verified: true,
    });
    const unverifiedC = await createTestUser(clientC, adminAuth, {
      email: "unverifiedc@example.test",
      password: "StrongPassword123!",
      verified: false,
    });
    const ownerD = await createTestUser(clientD, adminAuth, {
      email: "ownerd@example.test",
      password: "StrongPassword123!",
      verified: true,
    });
    const adminUser = await createTestUser(clientAdmin, adminAuth, {
      email: "admin@example.test",
      password: "StrongPassword123!",
      verified: true,
    });
    await adminDb.collection("admins").doc(adminUser.uid).set({ createdAt: FieldValue.serverTimestamp() });

    const futureUnlockMs = Date.now() + 7 * 24 * 60 * 60_000;
    const pastUnlockMs = Date.now() - 60_000;

    // Seed an already-unlocked sky for Owner A, an already-unlocked sky for unverified C,
    // and an inactive sky for Owner A.
    const pastSkyAId = "past_sky_owner_a_001";
    const pastSkyACode = "4101";
    const pastWishAId = "rk_past_wish_owner_a_1";
    await adminDb.collection("skies").doc(pastSkyAId).set({
      ownerUid: ownerA.uid,
      name: "Past Sky A",
      shareCode: pastSkyACode,
      timeZone: "Asia/Kolkata",
      unlockAt: Timestamp.fromMillis(pastUnlockMs),
      year: 2027,
      active: true,
      createdAt: FieldValue.serverTimestamp(),
    });
    await adminDb.collection("skyCodes").doc(pastSkyACode).set({
      skyId: pastSkyAId,
      ownerUid: ownerA.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
    await adminDb.collection("skies").doc(pastSkyAId).collection("rockets").doc(pastWishAId).set({
      nickname: "Friend",
      color: "gold",
      shape: "peony",
      slotSeed: 12,
      lit: false,
      litAt: null,
      reported: false,
      createdAt: FieldValue.serverTimestamp(),
    });
    await adminDb.collection("skies").doc(pastSkyAId).collection("wishes").doc(pastWishAId).set({
      message: "Happy New Year A (unlocked)!",
      ownerUid: ownerA.uid,
      unlockAt: Timestamp.fromMillis(pastUnlockMs),
      createdAt: FieldValue.serverTimestamp(),
    });

    const pastSkyCId = "past_sky_unver_c_001";
    const pastWishCId = "rk_past_wish_unver_c_1";
    await adminDb.collection("skies").doc(pastSkyCId).set({
      ownerUid: unverifiedC.uid,
      name: "Past Sky C",
      shareCode: "4102",
      timeZone: "Asia/Kolkata",
      unlockAt: Timestamp.fromMillis(pastUnlockMs),
      year: 2027,
      active: true,
      createdAt: FieldValue.serverTimestamp(),
    });
    await adminDb.collection("skies").doc(pastSkyCId).collection("wishes").doc(pastWishCId).set({
      message: "Should stay blocked for unverified user",
      ownerUid: unverifiedC.uid,
      unlockAt: Timestamp.fromMillis(pastUnlockMs),
      createdAt: FieldValue.serverTimestamp(),
    });

    const inactiveSkyId = "inactive_sky_test_001";
    const inactiveSkyCode = "4103";
    await adminDb.collection("skies").doc(inactiveSkyId).set({
      ownerUid: ownerA.uid,
      name: "Inactive Sky",
      shareCode: inactiveSkyCode,
      timeZone: "Asia/Kolkata",
      unlockAt: Timestamp.fromMillis(futureUnlockMs),
      year: 2027,
      active: false,
      createdAt: FieldValue.serverTimestamp(),
    });
    await adminDb.collection("skyCodes").doc(inactiveSkyCode).set({
      skyId: inactiveSkyId,
      ownerUid: ownerA.uid,
      createdAt: FieldValue.serverTimestamp(),
    });

    // Shared references created during Suite 1
    let ownerASkies = [];
    let firstCreatedRocket = null;

    console.log("Suite 1: Auth & Concurrent Sky Creation (POST /api/skies)");
    await test("Rejects unauthenticated sky creation (401)", async () => {
      const res = await apiJson("/api/skies", { method: "POST", body: { name: "Anon Sky" } });
      assert.equal(res.status, 401);
    });

    await test("Rejects unverified email/password user sky creation (403)", async () => {
      const res = await apiJson("/api/skies", {
        method: "POST",
        token: unverifiedC.token,
        body: { name: "Unverified Sky" },
      });
      assert.equal(res.status, 403);
    });

    await test("Rejects invalid sky name (400)", async () => {
      const res = await apiJson("/api/skies", {
        method: "POST",
        token: ownerA.token,
        body: { name: "x" },
      });
      assert.equal(res.status, 400);
    });

    await test("Creates 5 skies concurrently across owners with unique 4-digit codes", async () => {
      const responses = await Promise.all([
        apiJson("/api/skies", { method: "POST", token: ownerA.token, body: { name: "Sky A1" } }),
        apiJson("/api/skies", { method: "POST", token: ownerA.token, body: { name: "Sky A2" } }),
        apiJson("/api/skies", { method: "POST", token: ownerA.token, body: { name: "Sky A3" } }),
        apiJson("/api/skies", { method: "POST", token: ownerB.token, body: { name: "Sky B1" } }),
        apiJson("/api/skies", { method: "POST", token: ownerB.token, body: { name: "Sky B2" } }),
      ]);
      for (const r of responses) {
        assert.equal(r.status, 201, `Expected 201, got ${r.status}: ${JSON.stringify(r.data)}`);
        assert.equal(r.data?.ok, true);
        assert.match(r.data?.sky?.shareCode, /^\d{4}$/);
        assert.notEqual(r.data?.sky?.shareCode, "2027");
        assert.equal(r.data?.sky?.timeZone, "Asia/Kolkata");
        assert.equal(r.data?.sky?.active, true);
      }
      const codes = responses.map((r) => r.data.sky.shareCode);
      assert.equal(new Set(codes).size, 5, `Duplicate share codes allocated: ${codes.join(", ")}`);
      ownerASkies = responses.slice(0, 3).map((r) => r.data.sky);

      // Verify skyCodes and skies match in Firestore
      for (const r of responses) {
        const sky = r.data.sky;
        const codeSnap = await adminDb.collection("skyCodes").doc(sky.shareCode).get();
        assert.equal(codeSnap.exists, true);
        assert.equal(codeSnap.data().skyId, sky.id);
        assert.equal(codeSnap.data().ownerUid, sky.ownerUid);
      }
    });

    await test("Handles 5 concurrent sky creations from a single user (same rate-limit doc) & blocks 6th (429)", async () => {
      const burst = await Promise.all(
        [1, 2, 3, 4, 5].map((n) =>
          apiJson("/api/skies", {
            method: "POST",
            token: ownerD.token,
            body: { name: `Burst Sky D${n}` },
          })
        )
      );
      for (const r of burst) {
        assert.equal(r.status, 201, `Concurrent burst item failed (${r.status}): ${JSON.stringify(r.data)}`);
      }
      const burstCodes = burst.map((r) => r.data.sky.shareCode);
      assert.equal(new Set(burstCodes).size, 5, "Duplicate codes in same-user burst");

      const sixth = await apiJson("/api/skies", {
        method: "POST",
        token: ownerD.token,
        body: { name: "Burst Sky D6" },
      });
      assert.equal(sixth.status, 429, `Expected 429 on 6th sky, got ${sixth.status}: ${JSON.stringify(sixth.data)}`);
      assert.ok(Number(sixth.headers.get("retry-after")) >= 1, "Missing Retry-After header");
    });

    console.log("\nSuite 2: 4-Digit Sky Code Resolution (POST /api/sky-codes/resolve)");
    const primarySky = ownerASkies[0];
    assert.ok(primarySky, "Primary sky from Suite 1 is required");

    await test("Resolves demo code 2027 without Firestore sky lookup", async () => {
      const res = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: "10.20.0.1",
        body: { code: "2027" },
      });
      assert.equal(res.status, 200);
      assert.deepEqual(res.data, { ok: true, skyId: "demo-aurora-2027" });
    });

    await test("Rejects invalid code format (400)", async () => {
      const r1 = await apiJson("/api/sky-codes/resolve", { method: "POST", ip: "10.20.0.2", body: { code: "12" } });
      const r2 = await apiJson("/api/sky-codes/resolve", { method: "POST", ip: "10.20.0.2", body: { code: "abcd" } });
      assert.equal(r1.status, 400);
      assert.equal(r2.status, 400);
    });

    await test("Resolves valid sky code and leaks strictly { ok, skyId }", async () => {
      const res = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: "10.20.0.3",
        body: { code: primarySky.shareCode },
      });
      assert.equal(res.status, 200);
      assert.deepEqual(Object.keys(res.data).sort(), ["ok", "skyId"]);
      assert.equal(res.data.skyId, primarySky.id);
    });

    await test("Returns 404 for inactive sky code", async () => {
      const res = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: "10.20.0.4",
        body: { code: inactiveSkyCode },
      });
      assert.equal(res.status, 404);
    });

    await test("Locks out IP after 8 invalid sky code guesses (429 + Retry-After)", async () => {
      const ip = "10.20.30.1";
      const existingSnap = await adminDb.collection("skyCodes").get();
      const taken = new Set(existingSnap.docs.map((d) => d.id));
      taken.add("2027");
      const unusedCodes = [];
      for (let c = 9800; c <= 9999 && unusedCodes.length < 8; c += 1) {
        const s = String(c);
        if (!taken.has(s)) unusedCodes.push(s);
      }
      assert.equal(unusedCodes.length, 8);
      for (const code of unusedCodes) {
        const res = await apiJson("/api/sky-codes/resolve", { method: "POST", ip, body: { code } });
        assert.equal(res.status, 404, `Expected 404 for ${code}, got ${res.status}`);
      }
      // 9th attempt even with a VALID code must be locked out!
      const locked = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip,
        body: { code: primarySky.shareCode },
      });
      assert.equal(locked.status, 429, `Expected 429 lockout, got ${locked.status}`);
      assert.ok(Number(locked.headers.get("retry-after")) >= 1);
    });

    await test("Enforces 12 lookups / 5 min per IP even for valid codes (429 + Retry-After)", async () => {
      const ip = "10.20.30.2";
      for (let i = 0; i < 12; i += 1) {
        const res = await apiJson("/api/sky-codes/resolve", {
          method: "POST",
          ip,
          body: { code: primarySky.shareCode },
        });
        assert.equal(res.status, 200, `Lookup #${i + 1} failed with ${res.status}`);
      }
      const thirteenth = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip,
        body: { code: primarySky.shareCode },
      });
      assert.equal(thirteenth.status, 429);
      assert.ok(Number(thirteenth.headers.get("retry-after")) >= 1);
    });

    console.log("\nSuite 3: Wish Creation (POST /api/wishes) & Public Incremental Sync");
    await test("Rejects invalid JSON, invalid payload (400), and honeypot (403)", async () => {
      const badJson = await fetch(`${BASE_URL}/api/wishes`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.30.0.1" },
        body: "{bad",
      });
      assert.equal(badJson.status, 400);

      const badShape = await apiJson("/api/wishes", {
        method: "POST",
        ip: "10.30.0.2",
        body: {
          skyId: primarySky.id,
          nickname: "Tester",
          message: "Hello",
          color: "neon-invisible",
          shape: "peony",
        },
      });
      assert.equal(badShape.status, 400);

      const honeypot = await apiJson("/api/wishes", {
        method: "POST",
        ip: "10.30.0.3",
        body: {
          skyId: primarySky.id,
          nickname: "Bot",
          message: "Spam link",
          color: "gold",
          shape: "peony",
          website: "https://spam.example",
        },
      });
      assert.equal(honeypot.status, 403);
    });

    await test("Rejects non-existent sky (404) and inactive sky (409)", async () => {
      const missing = await apiJson("/api/wishes", {
        method: "POST",
        ip: "10.30.0.4",
        body: {
          skyId: "nonexistent_sky_id_999",
          nickname: "Guest",
          message: "Wishing into the void",
          color: "cyan",
          shape: "starburst",
        },
      });
      assert.equal(missing.status, 404);

      const inactive = await apiJson("/api/wishes", {
        method: "POST",
        ip: "10.30.0.5",
        body: {
          skyId: inactiveSkyId,
          nickname: "Guest",
          message: "Sky is inactive",
          color: "cyan",
          shape: "starburst",
        },
      });
      assert.equal(inactive.status, 409);
    });

    await test("Creates rocket (public, no message) + sealed wish (private) atomically for guest", async () => {
      const res = await apiJson("/api/wishes", {
        method: "POST",
        ip: "10.30.1.1",
        body: {
          skyId: primarySky.id,
          nickname: "Aarav",
          message: "May 2027 bring calm mornings and bright adventures!",
          color: "gold",
          shape: "chrysanthemum",
          website: "",
        },
      });
      assert.equal(res.status, 201, `Expected 201, got ${res.status}: ${JSON.stringify(res.data)}`);
      assert.equal(res.data?.ok, true);
      firstCreatedRocket = res.data.rocket;
      assert.equal("message" in firstCreatedRocket, false, "Public response must not expose wish message");

      const rocketSnap = await adminDb
        .collection("skies")
        .doc(primarySky.id)
        .collection("rockets")
        .doc(firstCreatedRocket.id)
        .get();
      const wishSnap = await adminDb
        .collection("skies")
        .doc(primarySky.id)
        .collection("wishes")
        .doc(firstCreatedRocket.id)
        .get();

      assert.equal(rocketSnap.exists, true);
      assert.equal("message" in rocketSnap.data(), false, "Rocket doc must NOT store wish message");
      assert.equal(wishSnap.exists, true);
      assert.equal(wishSnap.data().message, "May 2027 bring calm mornings and bright adventures!");
      assert.equal(wishSnap.data().ownerUid, ownerA.uid);
      assert.ok(wishSnap.data().unlockAt instanceof Timestamp);
    });

    await test("Supports incremental public rocket sync without reading wishes", async () => {
      const r1ClientSnap = await getDoc(
        doc(clientAnon.db, "skies", primarySky.id, "rockets", firstCreatedRocket.id)
      );
      const cursor = r1ClientSnap.data().createdAt;
      assert.ok(cursor instanceof ClientTimestamp);

      await new Promise((r) => setTimeout(r, 30));
      const secondRes = await apiJson("/api/wishes", {
        method: "POST",
        ip: "10.30.1.2",
        body: {
          skyId: primarySky.id,
          nickname: "Elena",
          message: "Second wish after cursor",
          color: "violet",
          shape: "ring",
        },
      });
      assert.equal(secondRes.status, 201);

      const syncQ = query(
        collection(clientAnon.db, "skies", primarySky.id, "rockets"),
        where("createdAt", ">", cursor)
      );
      const syncSnap = await getDocs(syncQ);
      assert.equal(syncSnap.size, 1);
      assert.equal(syncSnap.docs[0].id, secondRes.data.rocket.id);
      assert.equal("message" in syncSnap.docs[0].data(), false);
    });

    console.log("\nSuite 4: Wish Rate Limiting (POST /api/wishes)");
    const rateLimitSky = ownerASkies[1];

    await test("Handles 5 concurrent wishes from the same IP and enforces 15/10min per-IP limit (429)", async () => {
      const ip = "10.40.50.1";
      const burst = await Promise.all(
        [1, 2, 3, 4, 5].map((n) =>
          apiJson("/api/wishes", {
            method: "POST",
            ip,
            body: {
              skyId: rateLimitSky.id,
              nickname: `Burst${n}`,
              message: `Concurrent wish ${n}`,
              color: "emerald",
              shape: "willow",
            },
          })
        )
      );
      for (const r of burst) {
        assert.equal(r.status, 201, `Concurrent wish failed (${r.status}): ${JSON.stringify(r.data)}`);
      }
      for (let i = 6; i <= 15; i += 1) {
        const res = await apiJson("/api/wishes", {
          method: "POST",
          ip,
          body: {
            skyId: rateLimitSky.id,
            nickname: `Guest${i}`,
            message: `Wish ${i}`,
            color: "rose",
            shape: "heart",
          },
        });
        assert.equal(res.status, 201, `Wish #${i} from same IP failed (${res.status}): ${JSON.stringify(res.data)}`);
      }
      const sixteenth = await apiJson("/api/wishes", {
        method: "POST",
        ip,
        body: {
          skyId: rateLimitSky.id,
          nickname: "Guest16",
          message: "Should be rate limited",
          color: "silver",
          shape: "peony",
        },
      });
      assert.equal(sixteenth.status, 429);
      assert.ok(Number(sixteenth.headers.get("retry-after")) >= 1);
    });

    await test("Enforces 30 wishes/min per-sky limit across distinct IPs (429)", async () => {
      // rateLimitSky already received 15 wishes above; send 15 more from fresh IPs.
      for (let i = 16; i <= 30; i += 1) {
        const res = await apiJson("/api/wishes", {
          method: "POST",
          ip: `10.50.0.${i}`,
          body: {
            skyId: rateLimitSky.id,
            nickname: `SkyLimit${i}`,
            message: `Wish ${i}`,
            color: "amber",
            shape: "peony",
          },
        });
        assert.equal(res.status, 201, `Wish #${i} to sky failed (${res.status}): ${JSON.stringify(res.data)}`);
      }
      const thirtyFirst = await apiJson("/api/wishes", {
        method: "POST",
        ip: "10.50.0.99",
        body: {
          skyId: rateLimitSky.id,
          nickname: "OverLimit",
          message: "Too many wishes for this sky",
          color: "gold",
          shape: "peony",
        },
      });
      assert.equal(thirtyFirst.status, 429);
      assert.ok(Number(thirtyFirst.headers.get("retry-after")) >= 1);
    });

    console.log("\nSuite 5: Midnight Rejection (POST /api/wishes)");
    await test("Rejects wish submission after unlockAt with closed message and writes nothing", async () => {
      const beforeRockets = await adminDb.collection("skies").doc(pastSkyAId).collection("rockets").get();
      const beforeWishes = await adminDb.collection("skies").doc(pastSkyAId).collection("wishes").get();

      const res = await apiJson("/api/wishes", {
        method: "POST",
        ip: "10.60.0.1",
        body: {
          skyId: pastSkyAId,
          nickname: "LateGuest",
          message: "Happy New Year slightly late!",
          color: "gold",
          shape: "peony",
        },
      });
      assert.equal(res.status, 403);
      assert.equal(res.data?.error, "Wish submissions are now closed. Happy New Year 2027!");

      const afterRockets = await adminDb.collection("skies").doc(pastSkyAId).collection("rockets").get();
      const afterWishes = await adminDb.collection("skies").doc(pastSkyAId).collection("wishes").get();
      assert.equal(afterRockets.size, beforeRockets.size);
      assert.equal(afterWishes.size, beforeWishes.size);
    });

    console.log("\nSuite 6: Direct Firestore Security Rules (Client SDK)");
    await test("Blocks direct client writes/enumeration on skies, rockets, wishes, skyCodes, and _rateLimits", async () => {
      // Unauthenticated public get allowed
      const skyDoc = await getDoc(doc(clientAnon.db, "skies", primarySky.id));
      assert.equal(skyDoc.exists(), true);

      // Listing skies denied
      await assertPermissionDenied(getDocs(collection(clientAnon.db, "skies")), "anon list skies");
      // Direct sky create denied
      await assertPermissionDenied(
        setDoc(doc(clientAnon.db, "skies", "direct_sky_hack_1"), { ownerUid: ownerA.uid, name: "Hack", active: true }),
        "anon create sky"
      );
      // Direct rocket create denied
      await assertPermissionDenied(
        setDoc(doc(clientAnon.db, "skies", primarySky.id, "rockets", "rk_direct_hack_1"), {
          nickname: "Hack",
          color: "gold",
          shape: "peony",
          slotSeed: 1,
          lit: false,
          litAt: null,
          reported: false,
          createdAt: serverTimestamp(),
        }),
        "anon create rocket"
      );
      // Direct wish create denied
      await assertPermissionDenied(
        setDoc(doc(clientAnon.db, "skies", primarySky.id, "wishes", "rk_direct_hack_1"), {
          message: "Bypass",
          ownerUid: ownerA.uid,
          unlockAt: ClientTimestamp.fromMillis(futureUnlockMs),
          createdAt: serverTimestamp(),
        }),
        "anon create wish"
      );
      // Direct skyCodes get/list/write denied
      await assertPermissionDenied(getDoc(doc(clientAnon.db, "skyCodes", primarySky.shareCode)), "anon get skyCode");
      await assertPermissionDenied(getDocs(collection(clientAnon.db, "skyCodes")), "anon list skyCodes");
      await assertPermissionDenied(
        setDoc(doc(clientAnon.db, "skyCodes", "1111"), { skyId: primarySky.id, ownerUid: ownerA.uid }),
        "anon create skyCode"
      );
      // Direct _rateLimits read/write denied
      await assertPermissionDenied(getDocs(collection(clientAnon.db, "_rateLimits")), "anon list _rateLimits");
      await assertPermissionDenied(
        setDoc(doc(clientAnon.db, "_rateLimits", "fake"), { count: 0 }),
        "anon write _rateLimits"
      );
    });

    await test("Enforces midnight seal, owner rename/immutable fields, and unverified/non-owner denials", async () => {
      // Verified owner A CANNOT read sealed wish before midnight
      await assertPermissionDenied(
        getDoc(doc(clientA.db, "skies", primarySky.id, "wishes", firstCreatedRocket.id)),
        "ownerA read sealed wish before midnight"
      );
      // Verified owner A CANNOT light rocket before midnight
      await assertPermissionDenied(
        updateDoc(doc(clientA.db, "skies", primarySky.id, "rockets", firstCreatedRocket.id), { lit: true }),
        "ownerA light rocket before midnight"
      );
      // Verified owner A CAN rename sky, CANNOT modify active/unlockAt or delete directly
      await updateDoc(doc(clientA.db, "skies", primarySky.id), { name: "Renamed Sky A1" });
      await assertPermissionDenied(
        updateDoc(doc(clientA.db, "skies", primarySky.id), { active: false }),
        "ownerA modify active"
      );
      await assertPermissionDenied(
        updateDoc(doc(clientA.db, "skies", primarySky.id), { unlockAt: ClientTimestamp.fromMillis(pastUnlockMs) }),
        "ownerA modify unlockAt"
      );
      await assertPermissionDenied(
        deleteDoc(doc(clientA.db, "skies", primarySky.id)),
        "ownerA direct delete sky"
      );
      // Verified owner A CAN read unlocked wish & light rocket after midnight
      const unlockedWish = await getDoc(doc(clientA.db, "skies", pastSkyAId, "wishes", pastWishAId));
      assert.equal(unlockedWish.exists(), true);
      assert.equal(unlockedWish.data().message, "Happy New Year A (unlocked)!");
      await updateDoc(doc(clientA.db, "skies", pastSkyAId, "rockets", pastWishAId), { lit: true });

      // Verified owner A CAN file an abuse report
      await addDoc(collection(clientA.db, "reports"), {
        skyId: primarySky.id,
        rocketId: firstCreatedRocket.id,
        ownerUid: ownerA.uid,
        reason: "Testing report creation",
        status: "open",
        createdAt: serverTimestamp(),
      });

      // Verified owner A CAN delete an individual rocket and wish directly (throwaway doc)
      const throwawayRocketId = "rk_owner_delete_direct_1";
      await adminDb.collection("skies").doc(primarySky.id).collection("rockets").doc(throwawayRocketId).set({
        nickname: "Temp",
        color: "silver",
        shape: "peony",
        slotSeed: 9,
        lit: false,
        litAt: null,
        reported: false,
        createdAt: FieldValue.serverTimestamp(),
      });
      await adminDb.collection("skies").doc(primarySky.id).collection("wishes").doc(throwawayRocketId).set({
        message: "Temp wish",
        ownerUid: ownerA.uid,
        unlockAt: Timestamp.fromMillis(futureUnlockMs),
        createdAt: FieldValue.serverTimestamp(),
      });
      await deleteDoc(doc(clientA.db, "skies", primarySky.id, "rockets", throwawayRocketId));
      await deleteDoc(doc(clientA.db, "skies", primarySky.id, "wishes", throwawayRocketId));

      // Non-owner B CANNOT read Owner A's wish even AFTER midnight
      await assertPermissionDenied(
        getDoc(doc(clientB.db, "skies", pastSkyAId, "wishes", pastWishAId)),
        "ownerB read ownerA unlocked wish"
      );
      await assertPermissionDenied(
        updateDoc(doc(clientB.db, "skies", primarySky.id), { name: "Hijacked" }),
        "ownerB rename ownerA sky"
      );
      await assertPermissionDenied(
        deleteDoc(doc(clientB.db, "skies", primarySky.id, "rockets", firstCreatedRocket.id)),
        "ownerB delete ownerA rocket"
      );

      // Unverified password user C CANNOT read own wish even AFTER midnight
      await assertPermissionDenied(
        getDoc(doc(clientC.db, "skies", pastSkyCId, "wishes", pastWishCId)),
        "unverifiedC read own unlocked wish"
      );
      await assertPermissionDenied(
        getDocs(query(collection(clientC.db, "skies"), where("ownerUid", "==", unverifiedC.uid))),
        "unverifiedC list own skies"
      );

      // Admin CAN read own admin doc and moderate wishes via collectionGroup
      const adminMarker = await getDoc(doc(clientAdmin.db, "admins", adminUser.uid));
      assert.equal(adminMarker.exists(), true);
      const sealedViaAdmin = await getDoc(
        doc(clientAdmin.db, "skies", primarySky.id, "wishes", firstCreatedRocket.id)
      );
      assert.equal(sealedViaAdmin.exists(), true);
      const allWishes = await getDocs(collectionGroup(clientAdmin.db, "wishes"));
      assert.equal(allWishes.empty, false);
    });

    console.log("\nSuite 7: Owner Authorization & Recursive Deletion (DELETE /api/skies/[skyId])");
    await test("Blocks unauthorized deletions (401 unauth, 403 unverified, 403 non-owner, 400 bad id)", async () => {
      const rUnauth = await apiJson(`/api/skies/${primarySky.id}`, { method: "DELETE" });
      assert.equal(rUnauth.status, 401);

      const rUnver = await apiJson(`/api/skies/${pastSkyCId}`, {
        method: "DELETE",
        token: unverifiedC.token,
      });
      assert.equal(rUnver.status, 403);

      const rOther = await apiJson(`/api/skies/${primarySky.id}`, {
        method: "DELETE",
        token: ownerB.token,
      });
      assert.equal(rOther.status, 403);

      const rBadId = await apiJson("/api/skies/bad", { method: "DELETE", token: ownerA.token });
      assert.equal(rBadId.status, 400);

      // Confirm sky & code remain untouched
      assert.equal((await adminDb.collection("skies").doc(primarySky.id).get()).exists, true);
      assert.equal((await adminDb.collection("skyCodes").doc(primarySky.shareCode).get()).exists, true);
    });

    await test("Recursively deletes sky, rockets, wishes, scoped reports, and releases 4-digit code", async () => {
      // Seed an unrelated report for pastSkyAId so we verify scoped deletion
      const unrelatedReportRef = await adminDb.collection("reports").add({
        skyId: pastSkyAId,
        rocketId: pastWishAId,
        ownerUid: ownerA.uid,
        reason: "Unrelated sky report",
        status: "open",
        createdAt: FieldValue.serverTimestamp(),
      });
      // Seed 2 more reports specifically for primarySky
      await adminDb.collection("reports").add({
        skyId: primarySky.id,
        rocketId: firstCreatedRocket.id,
        ownerUid: ownerA.uid,
        reason: "Scoped report 2",
        status: "open",
        createdAt: FieldValue.serverTimestamp(),
      });

      const delRes = await apiJson(`/api/skies/${primarySky.id}`, {
        method: "DELETE",
        token: ownerA.token,
      });
      assert.equal(delRes.status, 200, `Delete failed: ${JSON.stringify(delRes.data)}`);
      assert.equal(delRes.data?.ok, true);
      assert.equal(delRes.data?.deleted?.rockets, 2);
      assert.equal(delRes.data?.deleted?.wishes, 2);
      assert.equal(delRes.data?.deleted?.reports, 2);

      assert.equal((await adminDb.collection("skies").doc(primarySky.id).get()).exists, false);
      assert.equal((await adminDb.collection("skyCodes").doc(primarySky.shareCode).get()).exists, false);
      assert.equal(
        (await adminDb.collection("skies").doc(primarySky.id).collection("rockets").get()).size,
        0
      );
      assert.equal(
        (await adminDb.collection("skies").doc(primarySky.id).collection("wishes").get()).size,
        0
      );
      assert.equal(
        (await adminDb.collection("reports").where("skyId", "==", primarySky.id).get()).size,
        0
      );
      assert.equal((await unrelatedReportRef.get()).exists, true, "Unrelated report must NOT be deleted");

      // Released code resolves to 404
      const codeRes = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: "10.70.0.1",
        body: { code: primarySky.shareCode },
      });
      assert.equal(codeRes.status, 404);

      // Retry deletion is safely idempotent
      const retryRes = await apiJson(`/api/skies/${primarySky.id}`, {
        method: "DELETE",
        token: ownerA.token,
      });
      assert.equal(retryRes.status, 200);
      assert.equal(retryRes.data?.alreadyDeleted, true);
    });

    await test("Handles chunked recursive deletion (>400 docs: 450 rockets & 450 wishes)", async () => {
      const bulkSkyId = "bulk_delete_sky_450_test";
      const bulkCode = "4199";
      await adminDb.collection("skies").doc(bulkSkyId).set({
        ownerUid: ownerA.uid,
        name: "Bulk Sky",
        shareCode: bulkCode,
        timeZone: "Asia/Kolkata",
        unlockAt: Timestamp.fromMillis(futureUnlockMs),
        year: 2027,
        active: true,
        createdAt: FieldValue.serverTimestamp(),
      });
      await adminDb.collection("skyCodes").doc(bulkCode).set({
        skyId: bulkSkyId,
        ownerUid: ownerA.uid,
        createdAt: FieldValue.serverTimestamp(),
      });

      const total = 450;
      for (let start = 0; start < total; start += 225) {
        const batch = adminDb.batch();
        const end = Math.min(total, start + 225);
        for (let i = start; i < end; i += 1) {
          const rid = `rk_bulk_${String(i).padStart(4, "0")}`;
          batch.set(adminDb.collection("skies").doc(bulkSkyId).collection("rockets").doc(rid), {
            nickname: `G${i}`,
            color: "gold",
            shape: "peony",
            slotSeed: i,
            lit: false,
            litAt: null,
            reported: false,
            createdAt: FieldValue.serverTimestamp(),
          });
          batch.set(adminDb.collection("skies").doc(bulkSkyId).collection("wishes").doc(rid), {
            message: `Bulk wish ${i}`,
            ownerUid: ownerA.uid,
            unlockAt: Timestamp.fromMillis(futureUnlockMs),
            createdAt: FieldValue.serverTimestamp(),
          });
        }
        await batch.commit();
      }

      const delRes = await apiJson(`/api/skies/${bulkSkyId}`, {
        method: "DELETE",
        token: ownerA.token,
      });
      assert.equal(delRes.status, 200, `Bulk delete failed: ${JSON.stringify(delRes.data)}`);
      assert.equal(delRes.data?.deleted?.rockets, total);
      assert.equal(delRes.data?.deleted?.wishes, total);
      assert.equal((await adminDb.collection("skies").doc(bulkSkyId).get()).exists, false);
      assert.equal((await adminDb.collection("skyCodes").doc(bulkCode).get()).exists, false);
      assert.equal(
        (await adminDb.collection("skies").doc(bulkSkyId).collection("rockets").get()).size,
        0
      );
      assert.equal(
        (await adminDb.collection("skies").doc(bulkSkyId).collection("wishes").get()).size,
        0
      );
    });

    await test("audit-orphans.mjs reports zero orphans after recursive deletions", async () => {
      const report = await runAuditOrphans();
      assert.equal(report.readOnly, true);
      assert.equal(report.orphans.rocketsCount, 0);
      assert.equal(report.orphans.wishesCount, 0);
      assert.equal(report.orphans.skyCodesCount, 0);
      assert.equal(report.orphans.reportsCount, 0);
    });

    console.log("\nSuite 8: Write Optimisations (Consolidated Rate Limits, Lantern Lit-Once, Profile Writes)");
    await test("Uses strictly ONE consolidated _rateLimits/code_ip_* doc per IP (no legacy writes)", async () => {
      const ip = "10.80.0.1";
      const targetSky = ownerASkies[2];
      const res = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip,
        body: { code: targetSky.shareCode },
      });
      assert.equal(res.status, 200);

      const consolidated = await adminDb
        .collection("_rateLimits")
        .doc(testRateLimitDocId("code_ip", ip))
        .get();
      assert.equal(consolidated.exists, true);
      assert.equal(consolidated.data().w5Count, 1);
      assert.equal(consolidated.data().w1hCount, 1);
      assert.equal(consolidated.data().failCount, 0);
      assert.equal(consolidated.data().legacyChecked, true);

      // Zero new legacy docs created
      assert.equal(
        (await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_ip_5m", ip)).get()).exists,
        false
      );
      assert.equal(
        (await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_ip_1h", ip)).get()).exists,
        false
      );
      assert.equal(
        (await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_fail_ip", ip)).get()).exists,
        false
      );
    });

    await test("Handles 15 concurrent code lookups from same IP (exactly 12 allowed, 3 rate-limited)", async () => {
      const ip = "10.80.0.2";
      const targetSky = ownerASkies[2];
      const responses = await Promise.all(
        Array.from({ length: 15 }, () =>
          apiJson("/api/sky-codes/resolve", {
            method: "POST",
            ip,
            body: { code: targetSky.shareCode },
          })
        )
      );
      const statuses = responses.map((r) => r.status);
      const okCount = statuses.filter((s) => s === 200).length;
      const limitedCount = statuses.filter((s) => s === 429).length;
      assert.equal(okCount, 12, `Expected 12 allowed, got statuses: ${statuses.join(",")}`);
      assert.equal(limitedCount, 3, `Expected 3 rate-limited, got statuses: ${statuses.join(",")}`);
      for (const r of responses.filter((x) => x.status === 429)) {
        assert.ok(Number(r.headers.get("retry-after")) >= 1);
      }
    });

    await test("Enforces 40/hour cap and resets expired 5-min & 10-min lockout windows independently", async () => {
      const targetSky = ownerASkies[2];
      const now = Date.now();

      // Case A: 40/hour cap
      const ipHour = "10.80.0.3";
      await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_ip", ipHour)).set({
        w5StartMs: now - 6 * 60_000, // expired 5m window
        w5Count: 12,
        w1hStartMs: now - 2 * 60_000, // active 1h window at 39
        w1hCount: 39,
        failStartMs: 0,
        failCount: 0,
        legacyChecked: true,
        expiresAt: Timestamp.fromMillis(now + 60 * 60_000),
        updatedAt: Timestamp.fromMillis(now),
      });
      const r40 = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: ipHour,
        body: { code: targetSky.shareCode },
      });
      assert.equal(r40.status, 200, "Expired 5m window should reset while 1h count is 39");
      const r41 = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: ipHour,
        body: { code: targetSky.shareCode },
      });
      assert.equal(r41.status, 429, "41st lookup in 1h window must be blocked");
      const snapHour = await adminDb
        .collection("_rateLimits")
        .doc(testRateLimitDocId("code_ip", ipHour))
        .get();
      assert.equal(snapHour.data().w5Count, 1);
      assert.equal(snapHour.data().w1hCount, 40);

      // Case B: Expired 10-min failed-attempt lockout lifts cleanly
      const ipExpiredFail = "10.80.0.4";
      await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_ip", ipExpiredFail)).set({
        w5StartMs: now - 6 * 60_000,
        w5Count: 8,
        w1hStartMs: now - 20 * 60_000,
        w1hCount: 8,
        failStartMs: now - 11 * 60_000, // expired 10m lockout
        failCount: 8,
        legacyChecked: true,
        expiresAt: Timestamp.fromMillis(now + 60 * 60_000),
        updatedAt: Timestamp.fromMillis(now),
      });
      const afterExpiry = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: ipExpiredFail,
        body: { code: targetSky.shareCode },
      });
      assert.equal(afterExpiry.status, 200, "Expired lockout must allow valid lookup again");
      const afterSnap = await adminDb
        .collection("_rateLimits")
        .doc(testRateLimitDocId("code_ip", ipExpiredFail))
        .get();
      assert.equal(afterSnap.data().failCount, 0);
      assert.equal(afterSnap.data().w1hCount, 9);
    });

    await test("Preserves active legacy _rateLimits docs without weakening limits", async () => {
      const targetSky = ownerASkies[2];
      const now = Date.now();

      // Legacy lockout at 8/10m blocks immediately with 0 writes to consolidated doc
      const ipLegLock = "10.80.1.1";
      await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_fail_ip", ipLegLock)).set({
        windowStartMs: now - 60_000,
        count: 8,
        expiresAt: Timestamp.fromMillis(now + 10 * 60_000),
        updatedAt: Timestamp.fromMillis(now),
      });
      const lockRes = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: ipLegLock,
        body: { code: targetSky.shareCode },
      });
      assert.equal(lockRes.status, 429);
      assert.equal(
        (await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_ip", ipLegLock)).get()).exists,
        false
      );

      // Legacy fail count 7 + 1 invalid guess -> 8 -> locks out next valid lookup
      const ipLegSeven = "10.80.1.2";
      await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_fail_ip", ipLegSeven)).set({
        windowStartMs: now - 30_000,
        count: 7,
        expiresAt: Timestamp.fromMillis(now + 10 * 60_000),
        updatedAt: Timestamp.fromMillis(now),
      });
      const takenSnap = await adminDb.collection("skyCodes").get();
      const taken = new Set(takenSnap.docs.map((d) => d.id));
      taken.add("2027");
      let unusedCode = "9700";
      for (let c = 9700; c <= 9799; c += 1) {
        if (!taken.has(String(c))) {
          unusedCode = String(c);
          break;
        }
      }
      const missRes = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: ipLegSeven,
        body: { code: unusedCode },
      });
      assert.equal(missRes.status, 404);
      const lockedAfterMiss = await apiJson("/api/sky-codes/resolve", {
        method: "POST",
        ip: ipLegSeven,
        body: { code: targetSky.shareCode },
      });
      assert.equal(lockedAfterMiss.status, 429);

      // Legacy 5m count at 11 -> 1 allowed, next blocked
      const ipLeg5m = "10.80.1.3";
      await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_ip_5m", ipLeg5m)).set({
        windowStartMs: now - 20_000,
        count: 11,
        expiresAt: Timestamp.fromMillis(now + 6 * 60_000),
        updatedAt: Timestamp.fromMillis(now),
      });
      assert.equal(
        (await apiJson("/api/sky-codes/resolve", { method: "POST", ip: ipLeg5m, body: { code: targetSky.shareCode } })).status,
        200
      );
      assert.equal(
        (await apiJson("/api/sky-codes/resolve", { method: "POST", ip: ipLeg5m, body: { code: targetSky.shareCode } })).status,
        429
      );

      // Legacy 1h count at 40 -> blocked immediately
      const ipLeg1h = "10.80.1.4";
      await adminDb.collection("_rateLimits").doc(testRateLimitDocId("code_ip_1h", ipLeg1h)).set({
        windowStartMs: now - 60_000,
        count: 40,
        expiresAt: Timestamp.fromMillis(now + 60 * 60_000),
        updatedAt: Timestamp.fromMillis(now),
      });
      assert.equal(
        (await apiJson("/api/sky-codes/resolve", { method: "POST", ip: ipLeg1h, body: { code: targetSky.shareCode } })).status,
        429
      );
    });

    await test("Atomic transaction preserves first-reveal litAt across simultaneous reveals from multiple sessions", async () => {
      const optSkyId = "past_sky_opt_lit_001";
      const optRocketId = "rk_opt_lit_once_001";
      await adminDb.collection("skies").doc(optSkyId).set({
        ownerUid: ownerA.uid,
        name: "Opt Lit Sky",
        shareCode: "4188",
        timeZone: "Asia/Kolkata",
        unlockAt: Timestamp.fromMillis(pastUnlockMs),
        year: 2027,
        active: true,
        createdAt: FieldValue.serverTimestamp(),
      });
      await adminDb.collection("skies").doc(optSkyId).collection("rockets").doc(optRocketId).set({
        nickname: "Maya",
        color: "gold",
        shape: "peony",
        slotSeed: 5,
        lit: false,
        litAt: null,
        reported: false,
        createdAt: FieldValue.serverTimestamp(),
      });
      await adminDb.collection("skies").doc(optSkyId).collection("wishes").doc(optRocketId).set({
        message: "Keep glowing!",
        ownerUid: ownerA.uid,
        unlockAt: Timestamp.fromMillis(pastUnlockMs),
        createdAt: FieldValue.serverTimestamp(),
      });

      // Open a second independent client session signed in as the same owner (simulates second device/tab)
      const clientA2 = createIsolatedClient("owner-a-device-2");
      clients.push(clientA2);
      await signInWithEmailAndPassword(clientA2.auth, ownerA.email, "StrongPassword123!");

      const sessions = [clientA, clientA2, clientA, clientA2, clientA];
      let writeCount = 0;

      // Mirror the exact atomic transaction from src/lib/repository.ts `revealWish`
      const results = await Promise.all(
        sessions.map(async (session) => {
          const wishRef = doc(session.db, "skies", optSkyId, "wishes", optRocketId);
          const rocketRef = doc(session.db, "skies", optSkyId, "rockets", optRocketId);
          const wishSnap = await getDoc(wishRef);
          assert.equal(wishSnap.data().message, "Keep glowing!");
          let wrote = false;
          await runTransaction(session.db, async (tx) => {
            wrote = false; // reset on transaction retry!
            const rSnap = await tx.get(rocketRef);
            if (!rSnap.exists() || rSnap.data()?.lit === true) {
              return;
            }
            tx.update(rocketRef, {
              lit: true,
              litAt: serverTimestamp(),
            });
            wrote = true;
          });
          if (wrote) writeCount += 1;
          return wishSnap.data().message;
        })
      );

      assert.equal(results.length, 5);
      assert.equal(writeCount, 1, `Expected exactly 1 winning transaction write, got ${writeCount}`);

      const firstLitSnap = await adminDb
        .collection("skies")
        .doc(optSkyId)
        .collection("rockets")
        .doc(optRocketId)
        .get();
      assert.equal(firstLitSnap.data().lit, true);
      const originalLitAt = firstLitSnap.data().litAt.toMillis();

      await new Promise((r) => setTimeout(r, 40));

      // Subsequent reopen via second device must still write 0 times & preserve original litAt
      let reopenWrote = false;
      const rRef2 = doc(clientA2.db, "skies", optSkyId, "rockets", optRocketId);
      await runTransaction(clientA2.db, async (tx) => {
        reopenWrote = false;
        const rSnap = await tx.get(rRef2);
        if (!rSnap.exists() || rSnap.data()?.lit === true) return;
        tx.update(rRef2, { lit: true, litAt: serverTimestamp() });
        reopenWrote = true;
      });
      assert.equal(reopenWrote, false);

      const afterReopen = await adminDb
        .collection("skies")
        .doc(optSkyId)
        .collection("rockets")
        .doc(optRocketId)
        .get();
      assert.equal(
        afterReopen.data().litAt.toMillis(),
        originalLitAt,
        "litAt must not be overwritten when lantern is already lit"
      );
    });

    await test("User profile writes respect Firestore rules for create, update, and unchanged reads", async () => {
      const userDocRef = doc(clientA.db, "users", ownerA.uid);
      await setDoc(userDocRef, {
        uid: ownerA.uid,
        email: ownerA.email,
        displayName: "Owner A",
        photoURL: "",
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
      const created = await getDoc(userDocRef);
      assert.equal(created.exists(), true);
      const originalCreatedAt = created.data().createdAt.toMillis();
      const originalLastLogin = created.data().lastLoginAt.toMillis();

      // Update with new displayName preserves createdAt
      await new Promise((r) => setTimeout(r, 30));
      await updateDoc(userDocRef, {
        email: ownerA.email,
        displayName: "Owner A Updated",
        photoURL: "",
        lastLoginAt: serverTimestamp(),
      });
      const updated = await getDoc(userDocRef);
      assert.equal(updated.data().displayName, "Owner A Updated");
      assert.equal(updated.data().createdAt.toMillis(), originalCreatedAt);
      assert.ok(updated.data().lastLoginAt.toMillis() >= originalLastLogin);
    });

    console.log("\n============================================");
    const passed = results.length - failedCount;
    console.log(`E2E Emulator Results: ${passed}/${results.length} passed, ${failedCount} failed`);
    console.log("============================================\n");

    if (failedCount > 0) {
      process.exitCode = 1;
    }
  } catch (err) {
    console.error("Fatal E2E runner error:", err);
    console.error("Isolated Next.js server logs:\n", server.getLogs());
    process.exitCode = 1;
  } finally {
    for (const c of clients) {
      try {
        await deleteClientApp(c.app);
      } catch {
        // ignore cleanup errors
      }
    }
    try {
      server.child.kill("SIGTERM");
    } catch {
      // ignore
    }
  }
}

main();
