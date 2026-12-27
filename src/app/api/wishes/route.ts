import { NextResponse, type NextRequest } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { WISHES_CLOSED_MESSAGE } from "@/lib/constants";
import { getFirebaseAdminServices, isFirebaseAdminConfigured } from "@/lib/server/firebaseAdmin";
import { getRequestClientIp } from "@/lib/server/http";
import {
  checkPersistentWishRateLimit,
  RateLimitUnavailableError,
} from "@/lib/server/rateLimit";
import type { FireworkColor, FireworkShape, Rocket } from "@/lib/types";
import { createWishSchema, generateRocketId } from "@/lib/validation";

class WishApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/**
 * Authoritative server-side wish creation endpoint using Firebase Admin SDK.
 * - Validates payload & honeypot strictly with Zod.
 * - Enforces persistent, shared Firestore rate limits (fail-closed on failure).
 * - Atomically verifies sky existence, active status, and server unlock deadline
 *   before writing public rocket metadata and private sealed wish documents.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = createWishSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const isHoneypot = firstIssue?.path?.[0] === "website";
    return NextResponse.json(
      { error: firstIssue?.message ?? "Invalid wish input." },
      { status: isHoneypot ? 403 : 400 }
    );
  }

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Wish submission service is temporarily unavailable." },
      { status: 503 }
    );
  }

  const ip = getRequestClientIp(req);
  try {
    const limit = await checkPersistentWishRateLimit(ip, parsed.data.skyId);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: limit.reason ?? "Too many wishes sent. Please wait a moment." },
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
      { error: "Unable to process wish submission right now." },
      { status: 503 }
    );
  }

  const { db } = getFirebaseAdminServices();
  const { skyId, nickname, message, color, shape } = parsed.data;
  const rocketId = generateRocketId();
  const slotSeed = Math.floor(Math.random() * 1000);
  const nowMs = Date.now();

  try {
    const createdRocket = await db.runTransaction(async (tx): Promise<Rocket> => {
      const skyRef = db.collection("skies").doc(skyId);
      const skySnap = await tx.get(skyRef);

      if (!skySnap.exists) {
        throw new WishApiError("This sky could not be found.", 404);
      }

      const skyData = skySnap.data() ?? {};
      if (skyData.active !== true) {
        throw new WishApiError("This sky is no longer accepting wishes.", 409);
      }

      const ownerUid = typeof skyData.ownerUid === "string" ? skyData.ownerUid : "";
      if (!ownerUid) {
        throw new WishApiError("This sky is unavailable.", 409);
      }

      const rawUnlock = skyData.unlockAt;
      const unlockAtMs =
        rawUnlock instanceof Timestamp
          ? rawUnlock.toMillis()
          : typeof rawUnlock === "number"
            ? rawUnlock
            : 0;

      if (!unlockAtMs || Date.now() >= unlockAtMs) {
        throw new WishApiError(WISHES_CLOSED_MESSAGE, 403);
      }

      const rocketRef = skyRef.collection("rockets").doc(rocketId);
      const wishRef = skyRef.collection("wishes").doc(rocketId);

      // Write public visual metadata and sealed private wish atomically
      tx.create(rocketRef, {
        nickname,
        color,
        shape,
        slotSeed,
        lit: false,
        litAt: null,
        reported: false,
        createdAt: FieldValue.serverTimestamp(),
      });

      tx.create(wishRef, {
        message,
        ownerUid,
        unlockAt: Timestamp.fromMillis(unlockAtMs),
        createdAt: FieldValue.serverTimestamp(),
      });

      return {
        id: rocketId,
        skyId,
        nickname,
        color: color as FireworkColor,
        shape: shape as FireworkShape,
        slotSeed,
        lit: false,
        litAtMs: null,
        reported: false,
        createdAtMs: nowMs,
      };
    });

    return NextResponse.json({ ok: true, rocket: createdRocket }, { status: 201 });
  } catch (err) {
    if (err instanceof WishApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not launch your wish right now. Please try again." },
      { status: 500 }
    );
  }
}
