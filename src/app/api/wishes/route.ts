import { NextResponse, type NextRequest } from "next/server";
import { checkServerWishRateLimit } from "@/lib/rateLimit";
import { createWishSchema } from "@/lib/validation";

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local";
}

/**
 * Server-side gate for wish submissions:
 * 1. Validates payload strictly with Zod (max 500 chars, color/shape enums, skyId format).
 * 2. Rejects bot honeypot submissions.
 * 3. Enforces per-IP and per-sky sliding-window rate limits.
 *
 * Firestore security rules independently enforce the same schema and the midnight seal,
 * so bypassing this endpoint still cannot violate data integrity or read sealed wishes.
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

  const ip = getClientIp(req);
  const limit = checkServerWishRateLimit(ip, parsed.data.skyId);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: limit.reason ?? "Too many requests. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      }
    );
  }

  return NextResponse.json({ ok: true });
}
