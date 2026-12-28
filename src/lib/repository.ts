import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { WISHES_CLOSED_MESSAGE } from "./constants";
import { getFirebaseServices } from "./firebase/client";
import { isFirebaseConfigured } from "./firebase/config";
import { createInitialDemoData, DEMO_SKY_CODE, DEMO_SKY_ID } from "./mockData";
import type { CreateWishInput, FireworkColor, FireworkShape, Rocket, Sky, Wish } from "./types";
import { generateRocketId, skyCodeSchema } from "./validation";

export const DEMO_STORE_KEY = "mw_demo_state_v1";

interface DemoState {
  sky: Sky;
  rockets: Rocket[];
  wishes: Record<string, Wish>;
}

function loadDemoState(): DemoState {
  if (typeof window === "undefined") {
    return createInitialDemoData();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed?.sky?.id && Array.isArray(parsed.rockets) && parsed.wishes) {
        if (!parsed.sky.shareCode) {
          parsed.sky.shareCode = DEMO_SKY_CODE;
          saveDemoState(parsed);
        }
        return parsed;
      }
    }
  } catch {
    // Reset corrupted local state.
  }
  const initial = createInitialDemoData();
  saveDemoState(initial);
  return initial;
}

function saveDemoState(state: DemoState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues.
  }
}

export function resetDemoState(): DemoState {
  const initial = createInitialDemoData();
  saveDemoState(initial);
  return initial;
}

export function isDemoSkyId(skyId: string): boolean {
  return skyId === DEMO_SKY_ID || skyId.startsWith("demo-");
}

function tsToMs(value: unknown, fallback = Date.now()): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === "number") return value;
  if (value && typeof (value as { toMillis?: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return fallback;
}

function mapDocToSky(id: string, data: Record<string, unknown>): Sky {
  return {
    id,
    ownerUid: String(data.ownerUid ?? ""),
    name: String(data.name ?? "Untitled Sky"),
    shareCode: typeof data.shareCode === "string" ? data.shareCode : undefined,
    timeZone: String(data.timeZone ?? "Asia/Kolkata"),
    unlockAtMs: tsToMs(data.unlockAt, Date.now() + 86_400_000),
    year: Number(data.year ?? new Date().getUTCFullYear() + 1),
    createdAtMs: tsToMs(data.createdAt, Date.now()),
    active: data.active !== false,
  };
}

function mapDocToRocket(skyId: string, id: string, data: Record<string, unknown>): Rocket {
  return {
    id,
    skyId,
    nickname: String(data.nickname ?? "Friend"),
    color: (data.color as FireworkColor) ?? "gold",
    shape: (data.shape as FireworkShape) ?? "peony",
    slotSeed: Number(data.slotSeed ?? 0),
    lit: Boolean(data.lit),
    litAtMs: data.litAt ? tsToMs(data.litAt) : null,
    reported: Boolean(data.reported),
    createdAtMs: tsToMs(data.createdAt, Date.now()),
  };
}

async function getAuthBearerToken(): Promise<string> {
  const services = getFirebaseServices();
  if (!services || !services.auth.currentUser) {
    throw new Error("Please sign in to continue.");
  }
  return services.auth.currentUser.getIdToken();
}

/**
 * Creates a new sky via the authenticated server-side API (atomic 4-digit code allocation).
 */
export async function createSkyRecord(params: {
  ownerUid: string;
  name: string;
  timeZone: string;
}): Promise<Sky> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured yet. Try Demo Mode to preview everything.");
  }

  const token = await getAuthBearerToken();
  const res = await fetch("/api/skies", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name: params.name }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    sky?: Sky;
    error?: string;
  };

  if (!res.ok || !payload.sky) {
    throw new Error(payload.error ?? "Failed to create your sky. Please try again.");
  }

  return payload.sky;
}

/**
 * Resolves a 4-digit numeric code (e.g. "4829" or demo "2027") via the rate-limited server API.
 * Throws user-friendly errors on rate limits or service errors; returns null if not found.
 */
export async function resolveSkyIdByCode(rawCode: string): Promise<string | null> {
  const parsed = skyCodeSchema.safeParse(rawCode);
  if (!parsed.success) return null;
  const code = parsed.data;

  if (code === DEMO_SKY_CODE) {
    return DEMO_SKY_ID;
  }

  const res = await fetch("/api/sky-codes/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });

  if (res.status === 404) {
    return null;
  }

  const payload = (await res.json().catch(() => ({}))) as {
    skyId?: string;
    error?: string;
  };

  if (!res.ok) {
    throw new Error(payload.error ?? "Could not look up that code right now. Please try again.");
  }

  return typeof payload.skyId === "string" && payload.skyId.length >= 8 ? payload.skyId : null;
}

export async function fetchOwnerSkies(ownerUid: string): Promise<Sky[]> {
  const services = getFirebaseServices();
  if (!services || !isFirebaseConfigured()) return [];

  const q = query(collection(services.db, "skies"), where("ownerUid", "==", ownerUid));
  const snapshot = await getDocs(q);
  const skies = snapshot.docs.map((d) => mapDocToSky(d.id, d.data()));
  return skies.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function fetchSkyAndRockets(skyId: string): Promise<{
  sky: Sky | null;
  rockets: Rocket[];
}> {
  if (isDemoSkyId(skyId) || !isFirebaseConfigured()) {
    if (!isDemoSkyId(skyId) && !isFirebaseConfigured()) {
      return { sky: null, rockets: [] };
    }
    const state = loadDemoState();
    return {
      sky: state.sky,
      rockets: [...state.rockets].sort((a, b) => b.createdAtMs - a.createdAtMs),
    };
  }

  const services = getFirebaseServices();
  if (!services) return { sky: null, rockets: [] };

  const skySnap = await getDoc(doc(services.db, "skies", skyId));
  if (!skySnap.exists()) return { sky: null, rockets: [] };
  const sky = mapDocToSky(skySnap.id, skySnap.data());

  const rocketsQuery = query(
    collection(services.db, "skies", skyId, "rockets"),
    orderBy("createdAt", "desc")
  );
  const rocketsSnap = await getDocs(rocketsQuery);
  const rockets = rocketsSnap.docs.map((d) => mapDocToRocket(skyId, d.id, d.data()));
  return { sky, rockets };
}

/**
 * Incremental fetch of PUBLIC rocket metadata ONLY (never reads private wishes).
 * Uses a 2s overlap window when `sinceCreatedAtMs > 0` to guard against clock skew
 * or concurrent commits — callers deduplicate by `rocket.id`.
 */
export async function fetchNewRocketsSince(
  sky: Sky,
  sinceCreatedAtMs: number
): Promise<Rocket[]> {
  if (sky.isDemo || isDemoSkyId(sky.id)) {
    const state = loadDemoState();
    return [...state.rockets].sort((a, b) => a.createdAtMs - b.createdAtMs);
  }

  const services = getFirebaseServices();
  if (!services) return [];

  const rocketsCol = collection(services.db, "skies", sky.id, "rockets");
  const safeCursor = Math.max(0, sinceCreatedAtMs);
  const q =
    safeCursor > 0
      ? query(
          rocketsCol,
          where("createdAt", ">", Timestamp.fromMillis(Math.max(0, safeCursor - 2000))),
          orderBy("createdAt", "desc"),
          limit(240)
        )
      : query(rocketsCol, orderBy("createdAt", "desc"), limit(240));

  const snap = await getDocs(q);
  const fetched = snap.docs.map((d) => mapDocToRocket(sky.id, d.id, d.data()));
  return fetched.sort((a, b) => a.createdAtMs - b.createdAtMs);
}

/**
 * Submits a new wish:
 * - In Demo mode: updates localStorage only (respecting demo unlock state).
 * - In Production: sends strictly to server-side `POST /api/wishes` (Admin SDK atomic write).
 */
export async function submitWish(
  sky: Sky,
  input: CreateWishInput,
  options?: { demoUnlocked?: boolean }
): Promise<{ rocket: Rocket }> {
  const now = Date.now();

  if (sky.isDemo || isDemoSkyId(sky.id)) {
    if (options?.demoUnlocked || now >= sky.unlockAtMs) {
      throw new Error(WISHES_CLOSED_MESSAGE);
    }
    const rocketId = generateRocketId();
    const slotSeed = Math.floor(Math.random() * 1000);
    const state = loadDemoState();
    const rocket: Rocket = {
      id: rocketId,
      skyId: sky.id,
      nickname: input.nickname,
      color: input.color,
      shape: input.shape,
      slotSeed,
      lit: false,
      litAtMs: null,
      reported: false,
      createdAtMs: now,
    };
    const wish: Wish = {
      id: rocketId,
      message: input.message,
      ownerUid: sky.ownerUid,
      unlockAtMs: sky.unlockAtMs,
      createdAtMs: now,
    };
    state.rockets = [rocket, ...state.rockets];
    state.wishes[rocketId] = wish;
    saveDemoState(state);
    return { rocket };
  }

  const res = await fetch("/api/wishes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    rocket?: Rocket;
    error?: string;
  };

  if (!res.ok || !payload.rocket) {
    throw new Error(payload.error ?? "Could not send your wish right now. Please try again.");
  }

  return { rocket: payload.rocket };
}

/**
 * Fetches the private wish text. For real Firestore, the server security rule
 * rejects this read with permission-denied until request.time >= resource.data.unlockAt.
 */
export async function revealWish(
  sky: Sky,
  rocketId: string,
  options?: { demoUnlocked?: boolean; alreadyLit?: boolean }
): Promise<Wish> {
  if (sky.isDemo || isDemoSkyId(sky.id)) {
    if (!options?.demoUnlocked) {
      throw new Error("SEALED_BEFORE_MIDNIGHT");
    }
    const state = loadDemoState();
    const wish = state.wishes[rocketId];
    if (!wish) {
      throw new Error("This wish could not be found.");
    }
    const idx = state.rockets.findIndex((r) => r.id === rocketId);
    if (idx >= 0 && !state.rockets[idx].lit) {
      state.rockets[idx] = { ...state.rockets[idx], lit: true, litAtMs: Date.now() };
      saveDemoState(state);
    }
    return wish;
  }

  const services = getFirebaseServices();
  if (!services) throw new Error("Database connection unavailable.");

  // Server enforces midnight seal + verified owner UID match here!
  const wishSnap = await getDoc(doc(services.db, "skies", sky.id, "wishes", rocketId));
  if (!wishSnap.exists()) {
    throw new Error("This wish is no longer available.");
  }

  const data = wishSnap.data();

  // Only persist lit status & litAt once — atomic transaction prevents concurrent tabs/devices
  // from overwriting the original first-reveal litAt timestamp or issuing duplicate writes.
  if (!options?.alreadyLit) {
    const rocketRef = doc(services.db, "skies", sky.id, "rockets", rocketId);
    try {
      await runTransaction(services.db, async (tx) => {
        const rocketSnap = await tx.get(rocketRef);
        if (!rocketSnap.exists() || rocketSnap.data()?.lit === true) {
          return;
        }
        tx.update(rocketRef, {
          lit: true,
          litAt: serverTimestamp(),
        });
      });
    } catch {
      // Non-critical visual metadata update must never block reading an unlocked wish.
    }
  }

  return {
    id: wishSnap.id,
    message: String(data.message ?? ""),
    ownerUid: String(data.ownerUid ?? ""),
    unlockAtMs: tsToMs(data.unlockAt, sky.unlockAtMs),
    createdAtMs: tsToMs(data.createdAt, Date.now()),
  };
}

export async function deleteRocketAndWish(sky: Sky, rocketId: string): Promise<void> {
  if (sky.isDemo || isDemoSkyId(sky.id)) {
    const state = loadDemoState();
    state.rockets = state.rockets.filter((r) => r.id !== rocketId);
    delete state.wishes[rocketId];
    saveDemoState(state);
    return;
  }

  const services = getFirebaseServices();
  if (!services) throw new Error("Database connection unavailable.");

  const batch = writeBatch(services.db);
  batch.delete(doc(services.db, "skies", sky.id, "rockets", rocketId));
  batch.delete(doc(services.db, "skies", sky.id, "wishes", rocketId));
  await batch.commit();
}

export async function reportRocketWish(params: {
  sky: Sky;
  rocketId: string;
  ownerUid: string;
  reason: string;
}): Promise<void> {
  const { sky, rocketId, ownerUid, reason } = params;

  if (sky.isDemo || isDemoSkyId(sky.id)) {
    const state = loadDemoState();
    const idx = state.rockets.findIndex((r) => r.id === rocketId);
    if (idx >= 0) {
      state.rockets[idx] = { ...state.rockets[idx], reported: true };
      saveDemoState(state);
    }
    return;
  }

  const services = getFirebaseServices();
  if (!services) throw new Error("Database connection unavailable.");

  const reportId = generateRocketId().replace(/^rk_/, "rp_");
  const batch = writeBatch(services.db);
  batch.set(doc(services.db, "reports", reportId), {
    skyId: sky.id,
    rocketId,
    ownerUid,
    reason,
    status: "open",
    createdAt: serverTimestamp(),
  });
  batch.update(doc(services.db, "skies", sky.id, "rockets", rocketId), {
    reported: true,
  });
  await batch.commit();
}

/**
 * Performs authenticated, complete server-side recursive deletion of a sky,
 * including all rockets, private wishes, moderation reports, and its 4-digit code.
 */
export async function deleteSkyRecord(skyId: string): Promise<void> {
  const token = await getAuthBearerToken();
  const res = await fetch(`/api/skies/${encodeURIComponent(skyId)}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(payload.error ?? "Could not delete sky. Please try again.");
  }
}
