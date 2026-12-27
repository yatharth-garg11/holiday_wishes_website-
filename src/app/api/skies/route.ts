import { NextResponse, type NextRequest } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { DEMO_SKY_CODE } from "@/lib/mockData";
import {
  AuthVerificationError,
  getFirebaseAdminServices,
  isFirebaseAdminConfigured,
  verifyAuthenticatedRequest,
} from "@/lib/server/firebaseAdmin";
import {
  checkPersistentSkyCreateRateLimit,
  RateLimitUnavailableError,
} from "@/lib/server/rateLimit";
import { getMidnightUtcMs, getNextNewYear } from "@/lib/time";
import type { Sky } from "@/lib/types";
import { generateSkyCode, generateSkyId, skyNameSchema } from "@/lib/validation";

const IST_TIMEZONE = "Asia/Kolkata";
const MAX_CODE_ALLOCATION_ATTEMPTS = 12;

/**
 * Authenticated server-side sky creation endpoint with atomic 4-digit code allocation.
 * Prevents duplicate code assignment during simultaneous sky creation via Firestore transaction.
 */
export async function POST(req: NextRequest) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Sky creation service is temporarily unavailable." },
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawName =
    body && typeof body === "object" && "name" in body
      ? (body as { name?: unknown }).name
      : "";
  const parsedName = skyNameSchema.safeParse(rawName);
  if (!parsedName.success) {
    return NextResponse.json(
      { error: parsedName.error.issues[0]?.message ?? "Please enter a valid sky name." },
      { status: 400 }
    );
  }

  try {
    const limit = await checkPersistentSkyCreateRateLimit(decoded.uid);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: limit.reason ?? "Too many skies created. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }
  } catch (err) {
    if (err instanceof RateLimitUnavailableError) {
      return NextResponse.json(
        { error: "Service is busy right now. Please try again in a moment." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create your sky right now." },
      { status: 503 }
    );
  }

  const { db } = getFirebaseAdminServices();
  const year = getNextNewYear(IST_TIMEZONE);
  const unlockAtMs = getMidnightUtcMs(year, IST_TIMEZONE);
  const skyId = generateSkyId();
  const nowMs = Date.now();

  try {
    const shareCode = await db.runTransaction(async (tx): Promise<string> => {
      for (let attempt = 0; attempt < MAX_CODE_ALLOCATION_ATTEMPTS; attempt += 1) {
        const candidate = generateSkyCode();
        if (candidate === DEMO_SKY_CODE) continue;

        const codeRef = db.collection("skyCodes").doc(candidate);
        const existingCode = await tx.get(codeRef);
        if (existingCode.exists) continue;

        const skyRef = db.collection("skies").doc(skyId);
        tx.create(skyRef, {
          ownerUid: decoded.uid,
          name: parsedName.data,
          shareCode: candidate,
          timeZone: IST_TIMEZONE,
          unlockAt: Timestamp.fromMillis(unlockAtMs),
          year,
          active: true,
          createdAt: FieldValue.serverTimestamp(),
        });

        tx.create(codeRef, {
          skyId,
          ownerUid: decoded.uid,
          createdAt: FieldValue.serverTimestamp(),
        });

        return candidate;
      }

      throw new Error("CODE_ALLOCATION_EXHAUSTED");
    });

    const sky: Sky = {
      id: skyId,
      ownerUid: decoded.uid,
      name: parsedName.data,
      shareCode,
      timeZone: IST_TIMEZONE,
      unlockAtMs,
      year,
      createdAtMs: nowMs,
      active: true,
    };

    return NextResponse.json({ ok: true, sky }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "CODE_ALLOCATION_EXHAUSTED") {
      return NextResponse.json(
        { error: "Could not assign a unique 4-digit sky code. Please try again." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create your sky. Please try again." },
      { status: 500 }
    );
  }
}
