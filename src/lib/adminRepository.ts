import type { User } from "firebase/auth";
import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { getFirebaseServices } from "./firebase/client";
import { isFirebaseConfigured } from "./firebase/config";
import type {
  ActivityEvent,
  AdminDashboardData,
  DailyMetricPoint,
  FireworkColor,
  TopSkySummary,
  UserProfile,
} from "./types";

const IST_TIMEZONE = "Asia/Kolkata";
const DAYS_WINDOW = 14;

function tsToMs(value: unknown, fallback = 0): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === "number") return value;
  if (value && typeof (value as { toMillis?: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return fallback;
}

function getIstDateKey(ms: number): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date(ms));
}

function getIstShortLabel(ms: number): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    month: "short",
    day: "numeric",
  }).format(new Date(ms));
}

function buildEmptyDailyWindow(days: number, nowMs: number): DailyMetricPoint[] {
  const points: DailyMetricPoint[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const ms = nowMs - i * 86_400_000;
    points.push({
      dateKey: getIstDateKey(ms),
      label: getIstShortLabel(ms),
      registrations: 0,
      skies: 0,
      wishes: 0,
    });
  }
  return points;
}

/**
 * Records or refreshes a signed-in Google user's profile in /users/{uid}.
 * Fails silently if Firestore rules aren't deployed yet so sign-in is never blocked.
 */
export async function upsertUserProfile(user: User): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const services = getFirebaseServices();
  if (!services) return;

  const userRef = doc(services.db, "users", user.uid);
  const email = (user.email ?? "").slice(0, 254);
  const displayName = (user.displayName ?? "Midnight User").slice(0, 120);
  const photoURL = (user.photoURL ?? "").slice(0, 500);

  const existing = await getDoc(userRef);
  if (existing.exists()) {
    await updateDoc(userRef, {
      email,
      displayName,
      photoURL,
      lastLoginAt: serverTimestamp(),
    });
    return;
  }

  await setDoc(userRef, {
    uid: user.uid,
    email,
    displayName,
    photoURL,
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  });
}

/**
 * Server-verified check against /admins/{uid}.
 * Only returns true when the UID document exists in Firestore (manageable ONLY in Firebase Console).
 */
export async function checkIsAdmin(uid: string): Promise<boolean> {
  if (!isFirebaseConfigured() || !uid) return false;
  const services = getFirebaseServices();
  if (!services) return false;

  try {
    const snap = await getDoc(doc(services.db, "admins", uid));
    return snap.exists();
  } catch {
    return false;
  }
}

/**
 * Loads aggregated website owner analytics directly from Firestore.
 * Strictly reads ONLY public/profile metadata (users, skies, public rocket metadata).
 * Private sealed /wishes message documents are NEVER queried or exposed.
 */
export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  const services = getFirebaseServices();
  if (!services || !isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }

  const nowMs = Date.now();
  const todayKey = getIstDateKey(nowMs);
  const warnings: string[] = [];

  const [usersRes, skiesRes, rocketsRes] = await Promise.allSettled([
    getDocs(collection(services.db, "users")),
    getDocs(collection(services.db, "skies")),
    getDocs(collectionGroup(services.db, "rockets")),
  ]);

  // 1. Registered Users
  const users: UserProfile[] = [];
  if (usersRes.status === "fulfilled") {
    for (const d of usersRes.value.docs) {
      const data = d.data();
      users.push({
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ""),
        displayName: String(data.displayName ?? "Unnamed User"),
        photoURL: String(data.photoURL ?? ""),
        createdAtMs: tsToMs(data.createdAt, 0),
        lastLoginAtMs: tsToMs(data.lastLoginAt, 0),
      });
    }
  } else {
    warnings.push("Could not load /users. Deploy the updated firestore.rules to track registrations.");
  }

  // 2. Skies Created
  interface RawSky {
    id: string;
    name: string;
    ownerUid: string;
    shareCode?: string;
    createdAtMs: number;
  }
  const skies: RawSky[] = [];
  const skyById = new Map<string, RawSky>();
  const skyCountByOwner = new Map<string, number>();

  if (skiesRes.status === "fulfilled") {
    for (const d of skiesRes.value.docs) {
      const data = d.data();
      const sky: RawSky = {
        id: d.id,
        name: String(data.name ?? "Untitled Sky"),
        ownerUid: String(data.ownerUid ?? ""),
        shareCode: typeof data.shareCode === "string" ? data.shareCode : undefined,
        createdAtMs: tsToMs(data.createdAt, 0),
      };
      skies.push(sky);
      skyById.set(sky.id, sky);
      skyCountByOwner.set(sky.ownerUid, (skyCountByOwner.get(sky.ownerUid) ?? 0) + 1);
    }
  } else {
    warnings.push("Could not list /skies. Ensure your UID is in /admins and firestore.rules are deployed.");
  }

  // 3. Wishes Sent (counted strictly from public /rockets metadata — zero message text read)
  interface RawRocket {
    id: string;
    skyId: string;
    nickname: string;
    color: FireworkColor;
    createdAtMs: number;
  }
  const rockets: RawRocket[] = [];
  const wishCountBySky = new Map<string, number>();

  if (rocketsRes.status === "fulfilled") {
    for (const d of rocketsRes.value.docs) {
      const data = d.data();
      // Path format: skies/{skyId}/rockets/{rocketId}
      const skyId = d.ref.parent.parent?.id ?? "";
      const rocket: RawRocket = {
        id: d.id,
        skyId,
        nickname: String(data.nickname ?? "Friend"),
        color: (data.color as FireworkColor) ?? "violet",
        createdAtMs: tsToMs(data.createdAt, 0),
      };
      rockets.push(rocket);
      if (skyId) {
        wishCountBySky.set(skyId, (wishCountBySky.get(skyId) ?? 0) + 1);
      }
    }
  } else {
    warnings.push(
      "Could not load wishes count across skies. Deploy firestore.rules & firestore.indexes.json."
    );
  }

  // Build 14-day IST metrics series
  const dailyMetrics = buildEmptyDailyWindow(DAYS_WINDOW, nowMs);
  const dailyByKey = new Map<string, DailyMetricPoint>();
  for (const point of dailyMetrics) {
    dailyByKey.set(point.dateKey, point);
  }

  let usersToday = 0;
  for (const u of users) {
    if (u.createdAtMs <= 0) continue;
    const key = getIstDateKey(u.createdAtMs);
    if (key === todayKey) usersToday += 1;
    const bucket = dailyByKey.get(key);
    if (bucket) bucket.registrations += 1;
  }

  let skiesToday = 0;
  for (const s of skies) {
    if (s.createdAtMs <= 0) continue;
    const key = getIstDateKey(s.createdAtMs);
    if (key === todayKey) skiesToday += 1;
    const bucket = dailyByKey.get(key);
    if (bucket) bucket.skies += 1;
  }

  let wishesToday = 0;
  for (const r of rockets) {
    if (r.createdAtMs <= 0) continue;
    const key = getIstDateKey(r.createdAtMs);
    if (key === todayKey) wishesToday += 1;
    const bucket = dailyByKey.get(key);
    if (bucket) bucket.wishes += 1;
  }

  // Most recent registrations
  const recentUsers = [...users]
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 15)
    .map((u) => ({
      ...u,
      skyCount: skyCountByOwner.get(u.uid) ?? 0,
    }));

  // Map uid -> displayName for readable activity feed
  const userNameByUid = new Map<string, string>();
  for (const u of users) {
    userNameByUid.set(u.uid, u.displayName || u.email || "A user");
  }

  // Unified chronological Website Activity feed (strictly NO wish messages)
  const activity: ActivityEvent[] = [];

  for (const u of users) {
    if (u.createdAtMs > 0) {
      activity.push({
        id: `reg_${u.uid}`,
        type: "registration",
        title: u.displayName || "New user registered",
        subtitle: u.email ? `Joined with ${u.email}` : "Signed in with Google",
        timestampMs: u.createdAtMs,
      });
    }
  }

  for (const s of skies) {
    if (s.createdAtMs > 0) {
      const ownerLabel = userNameByUid.get(s.ownerUid) ?? "A user";
      activity.push({
        id: `sky_${s.id}`,
        type: "sky",
        title: `Sky "${s.name}" created`,
        subtitle: s.shareCode
          ? `By ${ownerLabel} · Code ${s.shareCode}`
          : `By ${ownerLabel}`,
        timestampMs: s.createdAtMs,
      });
    }
  }

  for (const r of rockets) {
    if (r.createdAtMs > 0) {
      const skyName = skyById.get(r.skyId)?.name ?? "a sky";
      activity.push({
        id: `wish_${r.skyId}_${r.id}`,
        type: "wish",
        title: `${r.nickname} sent a lantern wish`,
        subtitle: `Launched into "${skyName}" (content sealed)`,
        timestampMs: r.createdAtMs,
        color: r.color,
      });
    }
  }

  activity.sort((a, b) => b.timestampMs - a.timestampMs);

  // Top skies by wish count
  const topSkies: TopSkySummary[] = [...skies]
    .map((s) => ({
      id: s.id,
      name: s.name,
      shareCode: s.shareCode,
      wishCount: wishCountBySky.get(s.id) ?? 0,
      createdAtMs: s.createdAtMs,
    }))
    .sort((a, b) => b.wishCount - a.wishCount || b.createdAtMs - a.createdAtMs)
    .slice(0, 6);

  return {
    totalUsers: users.length,
    totalSkies: skies.length,
    totalWishes: rockets.length,
    usersToday,
    skiesToday,
    wishesToday,
    dailyMetrics,
    recentUsers,
    recentActivity: activity.slice(0, 30),
    topSkies,
    warnings,
    fetchedAtMs: nowMs,
  };
}
