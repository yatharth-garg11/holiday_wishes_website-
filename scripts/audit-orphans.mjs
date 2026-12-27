/**
 * READ-ONLY Firestore orphan audit script.
 * Reports any rockets, wishes, reports, or skyCodes whose parent sky document no longer exists.
 * NEVER modifies or deletes any production data.
 *
 * Usage:
 *   node scripts/audit-orphans.mjs
 * Requires FIREBASE_ADMIN_* environment variables (or FIRESTORE_EMULATOR_HOST).
 */
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

function initDb() {
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    initializeApp({
      projectId:
        process.env.FIREBASE_ADMIN_PROJECT_ID ||
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
        "demo-midnight-wishes",
    });
    return getFirestore();
  }

  const rawJson = process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    const parsed = JSON.parse(
      rawJson.startsWith("{") ? rawJson : Buffer.from(rawJson, "base64").toString("utf8")
    );
    initializeApp({ credential: cert(parsed) });
    return getFirestore();
  }

  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    console.error(
      "Missing Firebase Admin credentials. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and FIREBASE_ADMIN_PRIVATE_KEY (or FIRESTORE_EMULATOR_HOST)."
    );
    process.exit(1);
  }

  initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
  return getFirestore();
}

async function main() {
  const db = initDb();
  const skiesSnap = await db.collection("skies").select().get();
  const validSkyIds = new Set(skiesSnap.docs.map((d) => d.id));

  const orphanRockets = [];
  const rocketsSnap = await db.collectionGroup("rockets").select().get();
  for (const doc of rocketsSnap.docs) {
    const parentSkyId = doc.ref.parent.parent?.id;
    if (!parentSkyId || !validSkyIds.has(parentSkyId)) {
      orphanRockets.push(doc.ref.path);
    }
  }

  const orphanWishes = [];
  const wishesSnap = await db.collectionGroup("wishes").select().get();
  for (const doc of wishesSnap.docs) {
    const parentSkyId = doc.ref.parent.parent?.id;
    if (!parentSkyId || !validSkyIds.has(parentSkyId)) {
      orphanWishes.push(doc.ref.path);
    }
  }

  const orphanCodes = [];
  const codesSnap = await db.collection("skyCodes").select("skyId").get();
  for (const doc of codesSnap.docs) {
    const skyId = doc.data().skyId;
    if (typeof skyId !== "string" || !validSkyIds.has(skyId)) {
      orphanCodes.push({ path: doc.ref.path, skyId });
    }
  }

  const orphanReports = [];
  const reportsSnap = await db.collection("reports").select("skyId").get();
  for (const doc of reportsSnap.docs) {
    const skyId = doc.data().skyId;
    if (typeof skyId !== "string" || !validSkyIds.has(skyId)) {
      orphanReports.push({ path: doc.ref.path, skyId });
    }
  }

  console.log(
    JSON.stringify(
      {
        readOnly: true,
        activeSkiesCount: validSkyIds.size,
        orphans: {
          rocketsCount: orphanRockets.length,
          rockets: orphanRockets,
          wishesCount: orphanWishes.length,
          wishes: orphanWishes,
          skyCodesCount: orphanCodes.length,
          skyCodes: orphanCodes,
          reportsCount: orphanReports.length,
          reports: orphanReports,
        },
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error("Audit failed:", err);
  process.exit(1);
});
