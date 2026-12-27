import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth, type Auth, type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import type { NextRequest } from "next/server";

if (typeof window !== "undefined") {
  throw new Error("firebaseAdmin must only be imported on the server.");
}

let cachedApp: App | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

function isEmulatorMode(): boolean {
  return Boolean(
    process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST
  );
}

function parseServiceAccountFromEnv(): ServiceAccount | null {
  const rawJson = process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const jsonStr = rawJson.startsWith("{")
        ? rawJson
        : Buffer.from(rawJson, "base64").toString("utf8");
      const parsed = JSON.parse(jsonStr) as {
        project_id?: string;
        projectId?: string;
        client_email?: string;
        clientEmail?: string;
        private_key?: string;
        privateKey?: string;
      };
      const projectId = parsed.project_id ?? parsed.projectId;
      const clientEmail = parsed.client_email ?? parsed.clientEmail;
      const privateKey = (parsed.private_key ?? parsed.privateKey)?.replace(/\\n/g, "\n");
      if (projectId && clientEmail && privateKey) {
        return { projectId, clientEmail, privateKey };
      }
    } catch {
      return null;
    }
  }

  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();

  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
}

export function isFirebaseAdminConfigured(): boolean {
  if (isEmulatorMode()) {
    return Boolean(
      process.env.FIREBASE_ADMIN_PROJECT_ID?.trim() ||
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
        process.env.GCLOUD_PROJECT?.trim()
    );
  }
  return Boolean(parseServiceAccountFromEnv());
}

export function getFirebaseAdminServices(): {
  app: App;
  auth: Auth;
  db: Firestore;
} {
  if (cachedApp && cachedAuth && cachedDb) {
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  }

  const existingApps = getApps();
  if (existingApps.length > 0) {
    cachedApp = existingApps[0];
  } else if (isEmulatorMode()) {
    const projectId =
      process.env.FIREBASE_ADMIN_PROJECT_ID?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
      process.env.GCLOUD_PROJECT?.trim() ||
      "demo-midnight-wishes";
    cachedApp = initializeApp({ projectId });
  } else {
    const serviceAccount = parseServiceAccountFromEnv();
    if (!serviceAccount) {
      throw new Error(
        "Firebase Admin SDK is not configured. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and FIREBASE_ADMIN_PRIVATE_KEY (or FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON)."
      );
    }
    cachedApp = initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.projectId,
    });
  }

  cachedAuth = getAuth(cachedApp);
  cachedDb = getFirestore(cachedApp);
  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

export class AuthVerificationError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

/**
 * Verifies the Bearer Firebase ID token on authenticated API endpoints and
 * enforces email verification for email/password accounts (matching Firestore rules).
 */
export async function verifyAuthenticatedRequest(
  req: NextRequest
): Promise<DecodedIdToken> {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) {
    throw new AuthVerificationError("Authentication required. Please sign in.", 401);
  }
  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new AuthVerificationError("Authentication token is missing.", 401);
  }

  const { auth } = getFirebaseAdminServices();
  let decoded: DecodedIdToken;
  try {
    decoded = await auth.verifyIdToken(token, !isEmulatorMode());
  } catch {
    throw new AuthVerificationError("Your session expired or is invalid. Please sign in again.", 401);
  }

  const provider = decoded.firebase?.sign_in_provider;
  if (provider === "anonymous") {
    throw new AuthVerificationError("Anonymous accounts cannot perform this action.", 403);
  }
  if (provider === "password" && decoded.email_verified !== true) {
    throw new AuthVerificationError("Please verify your email address before continuing.", 403);
  }

  return decoded;
}
