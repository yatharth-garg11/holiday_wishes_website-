import { NextResponse } from "next/server";
import { isFirebaseConfigured } from "@/lib/firebase/config";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "Midnight Wishes",
    firebaseConfigured: isFirebaseConfigured(),
  });
}
