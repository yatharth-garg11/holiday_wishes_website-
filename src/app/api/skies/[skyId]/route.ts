import { NextResponse, type NextRequest } from "next/server";
import {
  AuthVerificationError,
  getFirebaseAdminServices,
  isFirebaseAdminConfigured,
  verifyAuthenticatedRequest,
} from "@/lib/server/firebaseAdmin";
import { skyIdSchema } from "@/lib/validation";

const DELETE_CHUNK_SIZE = 400;

async function deleteCollectionInChunks(
  colRef: FirebaseFirestore.CollectionReference
): Promise<number> {
  const db = colRef.firestore;
  let totalDeleted = 0;

  while (true) {
    const snap = await colRef.limit(DELETE_CHUNK_SIZE).get();
    if (snap.empty) break;

    const batch = db.batch();
    for (const doc of snap.docs) {
      batch.delete(doc.ref);
    }
    await batch.commit();
    totalDeleted += snap.size;

    if (snap.size < DELETE_CHUNK_SIZE) break;
  }

  return totalDeleted;
}

async function deleteReportsForSky(
  db: FirebaseFirestore.Firestore,
  skyId: string
): Promise<number> {
  let totalDeleted = 0;

  while (true) {
    const snap = await db
      .collection("reports")
      .where("skyId", "==", skyId)
      .limit(DELETE_CHUNK_SIZE)
      .get();
    if (snap.empty) break;

    const batch = db.batch();
    for (const doc of snap.docs) {
      batch.delete(doc.ref);
    }
    await batch.commit();
    totalDeleted += snap.size;

    if (snap.size < DELETE_CHUNK_SIZE) break;
  }

  return totalDeleted;
}

/**
 * Authenticated, safely retryable recursive sky deletion using Firebase Admin SDK.
 * 1. Verifies Firebase ID token & sky ownership.
 * 2. Marks sky `active: false` first so no new submissions arrive mid-deletion.
 * 3. Deletes all rockets, private wishes, and related reports in chunks of 400.
 * 4. Deletes parent sky document and releases its 4-digit share code ONLY after cleanup succeeds.
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ skyId: string }> }
) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Sky deletion service is temporarily unavailable." },
      { status: 503 }
    );
  }

  let decoded;
  try {
    decoded = await verifyAuthenticatedRequest(req);
  } catch (err) {
    if (err instanceof AuthVerificationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Authentication failed." }, { status: 401 });
  }

  const { skyId } = await context.params;
  const parsedId = skyIdSchema.safeParse(skyId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid sky ID." }, { status: 400 });
  }

  const { db } = getFirebaseAdminServices();
  const skyRef = db.collection("skies").doc(parsedId.data);

  try {
    const skySnap = await skyRef.get();
    if (!skySnap.exists) {
      return NextResponse.json({ ok: true, alreadyDeleted: true });
    }

    const skyData = skySnap.data() ?? {};
    if (skyData.ownerUid !== decoded.uid) {
      return NextResponse.json(
        { error: "You do not have permission to delete this sky." },
        { status: 403 }
      );
    }

    const shareCode =
      typeof skyData.shareCode === "string" && /^\d{4}$/.test(skyData.shareCode)
        ? skyData.shareCode
        : null;

    // Step 1: Deactivate first so concurrent wishes cannot be accepted during cleanup.
    if (skyData.active !== false) {
      await skyRef.update({ active: false });
    }

    // Step 2: Recursively delete subcollections & related moderation reports in safe chunks.
    const deletedRockets = await deleteCollectionInChunks(skyRef.collection("rockets"));
    const deletedWishes = await deleteCollectionInChunks(skyRef.collection("wishes"));
    const deletedReports = await deleteReportsForSky(db, parsedId.data);

    // Step 3: Delete parent sky and release its 4-digit code atomically ONLY after cleanup succeeds.
    await db.runTransaction(async (tx) => {
      const latestSky = await tx.get(skyRef);
      if (!latestSky.exists) return;

      if (shareCode) {
        const codeRef = db.collection("skyCodes").doc(shareCode);
        const codeSnap = await tx.get(codeRef);
        if (codeSnap.exists && codeSnap.data()?.skyId === parsedId.data) {
          tx.delete(codeRef);
        }
      }

      tx.delete(skyRef);
    });

    return NextResponse.json({
      ok: true,
      deleted: {
        rockets: deletedRockets,
        wishes: deletedWishes,
        reports: deletedReports,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not complete sky deletion. Please try again to finish removing it." },
      { status: 500 }
    );
  }
}
