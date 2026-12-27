import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { MAX_ROCKETS_PER_SKY, WISHES_CLOSED_MESSAGE } from "./constants";
import { getFirebaseServices } from "./firebase/client";
import { isFirebaseConfigured } from "./firebase/config";
import { createInitialDemoData, DEMO_SKY_CODE, DEMO_SKY_ID } from "./mockData";
import { getMidnightUtcMs, getNextNewYear } from "./time";
import type { CreateWishInput, FireworkColor, FireworkShape, Rocket, Sky, Wish } from "./types";
import { generateRocketId, generateSkyCode, generateSkyId, skyCodeSchema } from "./validation";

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
    timeZone: String(data.timeZone ?? "UTC"),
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

async function allocateUniqueSkyCode(
  db: ReturnType<typeof getFirebaseServices> extends infer T
    ? T extends { db: infer D }
      ? D
      : never
    : never
): Promise<string> {
  const maxAttempts = 10;
  for (let i = 0; i < maxAttempts; i += 1) {
    const candidate = generateSkyCode();
    if (candidate === DEMO_SKY_CODE) continue;
    const snap = await getDoc(doc(db, "skyCodes", candidate));
    if (!snap.exists()) return candidate;
  }
  throw new Error("Could not generate a unique 4-digit sky code. Please try again.");
}

export async function createSkyRecord(params: {
  ownerUid: string;
  name: string;
  timeZone: string;
}): Promise<Sky> {
  const year = getNextNewYear(params.timeZone);
  const unlockAtMs = getMidnightUtcMs(year, params.timeZone);
  const skyId = generateSkyId();

  const services = getFirebaseServices();
  if (!services || !isFirebaseConfigured()) {
    throw new Error("Firebase is not configured yet. Try Demo Mode to preview everything.");
  }

  const shareCode = await allocateUniqueSkyCode(services.db);
  const skyRef = doc(services.db, "skies", skyId);
  const codeRef = doc(services.db, "skyCodes", shareCode);
  const batch = writeBatch(services.db);
  batch.set(skyRef, {
    ownerUid: params.ownerUid,
    name: params.name,
    shareCode,
    timeZone: params.timeZone,
    unlockAt: Timestamp.fromMillis(unlockAtMs),
    year,
    active: true,
    createdAt: serverTimestamp(),
  });
  batch.set(codeRef, {
    skyId,
    ownerUid: params.ownerUid,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (code === "permission-denied" || msg.includes("permission")) {
      throw new Error(WISHES_CLOSED_MESSAGE);
    }
    throw err;
  }

  return {
    id: skyId,
    ownerUid: params.ownerUid,
    name: params.name,
    shareCode,
    timeZone: params.timeZone,
    unlockAtMs,
    year,
    createdAtMs: Date.now(),
    active: true,
  };
}

/**
 * Resolves a 4-digit numeric code (e.g. "4829" or demo "2027") into its skyId.
 * Returns null if the code does not match any active sky.
 */
export async function resolveSkyIdByCode(rawCode: string): Promise<string | null> {
  const parsed = skyCodeSchema.safeParse(rawCode);
  if (!parsed.success) return null;
  const code = parsed.data;

  if (code === DEMO_SKY_CODE) {
    return DEMO_SKY_ID;
  }

  if (!isFirebaseConfigured()) {
    return null;
  }

  const services = getFirebaseServices();
  if (!services) return null;

  const snap = await getDoc(doc(services.db, "skyCodes", code));
  if (!snap.exists()) return null;
  const skyId = snap.data().skyId;
  return typeof skyId === "string" && skyId.length >= 8 ? skyId : null;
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
          limit(MAX_ROCKETS_PER_SKY)
        )
      : query(rocketsCol, orderBy("createdAt", "desc"), limit(MAX_ROCKETS_PER_SKY));

  const snap = await getDocs(q);
  const fetched = snap.docs.map((d) => mapDocToRocket(sky.id, d.id, d.data()));
  return fetched.sort((a, b) => a.createdAtMs - b.createdAtMs);
}

export async function submitWish(
  sky: Sky,
  input: CreateWishInput,
  options?: { demoUnlocked?: boolean }
): Promise<{ rocket: Rocket }> {
  const rocketId = generateRocketId();
  const slotSeed = Math.floor(Math.random() * 1000);
  const now = Date.now();

  if (sky.isDemo || isDemoSkyId(sky.id)) {
    if (options?.demoUnlocked || now >= sky.unlockAtMs) {
      throw new Error(WISHES_CLOSED_MESSAGE);
    }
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

  // First check server-side API route for IP rate-limiting & honeypot screening.
  // Fails open gracefully only if static hosting doesn't serve /api/wishes.
  try {
    const checkRes = await fetch("/api/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (checkRes.status === 429 || checkRes.status === 400 || checkRes.status === 403) {
      const payload = (await checkRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(payload.error ?? "Could not send wish right now. Please try again.");
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes("Failed to fetch")) {
      throw err;
    }
  }

  const services = getFirebaseServices();
  if (!services) {
    throw new Error("Database connection unavailable.");
  }

  // Write public rocket metadata and sealed private wish atomically in SEPARATE collections.
  const batch = writeBatch(services.db);
  const rocketRef = doc(services.db, "skies", sky.id, "rockets", rocketId);
  const wishRef = doc(services.db, "skies", sky.id, "wishes", rocketId);

  batch.set(rocketRef, {
    nickname: input.nickname,
    color: input.color,
    shape: input.shape,
    slotSeed,
    lit: false,
    litAt: null,
    reported: false,
    createdAt: serverTimestamp(),
  });

  batch.set(wishRef, {
    message: input.message,
    ownerUid: sky.ownerUid,
    unlockAt: Timestamp.fromMillis(sky.unlockAtMs),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (code === "permission-denied" || msg.includes("permission")) {
      throw new Error(WISHES_CLOSED_MESSAGE);
    }
    throw err;
  }

  return {
    rocket: {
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
    },
  };
}

/**
 * Fetches the private wish text. For real Firestore, the server security rule
 * rejects this read with permission-denied until request.time >= resource.data.unlockAt.
 */
export async function revealWish(
  sky: Sky,
  rocketId: string,
  options?: { demoUnlocked?: boolean }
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
    // Mark rocket as lit in local demo state.
    const idx = state.rockets.findIndex((r) => r.id === rocketId);
    if (idx >= 0 && !state.rockets[idx].lit) {
      state.rockets[idx] = { ...state.rockets[idx], lit: true, litAtMs: Date.now() };
      saveDemoState(state);
    }
    return wish;
  }

  const services = getFirebaseServices();
  if (!services) throw new Error("Database connection unavailable.");

  // Server enforces midnight seal + owner UID match here!
  const wishSnap = await getDoc(doc(services.db, "skies", sky.id, "wishes", rocketId));
  if (!wishSnap.exists()) {
    throw new Error("This wish is no longer available.");
  }

  const data = wishSnap.data();
  // Mark rocket lit after reading the sealed wish (best-effort if already lit).
  const rocketRef = doc(services.db, "skies", sky.id, "rockets", rocketId);
  await updateDoc(rocketRef, {
    lit: true,
    litAt: serverTimestamp(),
  }).catch(() => undefined);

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
  try {
    await batch.commit();
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (code === "permission-denied" || msg.includes("permission")) {
      throw new Error(WISHES_CLOSED_MESSAGE);
    }
    throw err;
  }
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
  try {
    await batch.commit();
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (code === "permission-denied" || msg.includes("permission")) {
      throw new Error(WISHES_CLOSED_MESSAGE);
    }
    throw err;
  }
}

export async function deleteSkyRecord(skyId: string, shareCode?: string): Promise<void> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Database connection unavailable.");
  if (shareCode) {
    const batch = writeBatch(services.db);
    batch.delete(doc(services.db, "skies", skyId));
    batch.delete(doc(services.db, "skyCodes", shareCode));
    try {
    await batch.commit();
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (code === "permission-denied" || msg.includes("permission")) {
      throw new Error(WISHES_CLOSED_MESSAGE);
    }
    throw err;
  }
    return;
  }
  await deleteDoc(doc(services.db, "skies", skyId));
}
