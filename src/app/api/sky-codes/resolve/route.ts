import { NextResponse, type NextRequest } from "next/server";
import { DEMO_SKY_CODE, DEMO_SKY_ID } from "@/lib/mockData";
import { getFirebaseAdminServices, isFirebaseAdminConfigured } from "@/lib/server/firebaseAdmin";
import { getRequestClientIp } from "@/lib/server/http";
import {
  checkPersistentCodeLookupRateLimit,
  RateLimitUnavailableError,
  recordFailedSkyCodeLookup,
} from "@/lib/server/rateLimit";
import { skyCodeSchema } from "@/lib/validation";

/**
 * Protected server-side 4-digit sky code lookup endpoint.
 * - Enforces persistent per-IP & failed-attempt rate limiting (blocks automated enumeration).
 * - Never exposes ownerUid, emails, or internal metadata — returns strictly `{ skyId }`.
 * - Preserves Demo code "2027" with zero Firestore reads.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawCode =
    body && typeof body === "object" && "code" in body
      ? (body as { code?: unknown }).code
      : "";
  const parsed = skyCodeSchema.safeParse(rawCode);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please enter a valid 4-digit sky code." },
      { status: 400 }
    );
  }

  const code = parsed.data;
  if (code === DEMO_SKY_CODE) {
    return NextResponse.json({ ok: true, skyId: DEMO_SKY_ID });
  }

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Sky code lookup service is temporarily unavailable." },
      { status: 503 }
    );
  }

  const ip = getRequestClientIp(req);
  try {
    const limit = await checkPersistentCodeLookupRateLimit(ip);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: limit.reason ?? "Too many attempts. Please wait a few minutes." },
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
      { error: "Unable to look up sky codes right now." },
      { status: 503 }
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const codeSnap = await db.collection("skyCodes").doc(code).get();
    if (!codeSnap.exists) {
      await recordFailedSkyCodeLookup(ip);
      return NextResponse.json(
        { error: "No sky found for that code. Double-check with your friend!" },
        { status: 404 }
      );
    }

    const skyId = codeSnap.data()?.skyId;
    if (typeof skyId !== "string" || skyId.length < 8) {
      await recordFailedSkyCodeLookup(ip);
      return NextResponse.json(
        { error: "No sky found for that code." },
        { status: 404 }
      );
    }

    const skySnap = await db.collection("skies").doc(skyId).get();
    if (!skySnap.exists || skySnap.data()?.active !== true) {
      await recordFailedSkyCodeLookup(ip);
      return NextResponse.json(
        { error: "No active sky found for that code." },
        { status: 404 }
      );
    }

    // Expose strictly the share capability skyId — zero ownerUid or internal metadata.
    return NextResponse.json({ ok: true, skyId });
  } catch {
    return NextResponse.json(
      { error: "Could not look up that code right now. Please try again." },
      { status: 500 }
    );
  }
}
