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
  writeBatch,
} from "firebase/firestore";
import { getFirebaseServices } from "./firebase/client";
import { isFirebaseConfigured } from "./firebase/config";
import type {
  ActivityEvent,
  AdminDashboardData,
  AdminWishRecord,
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

function shortUid(uid: string): string {
  if (!uid) return "Unknown user";
  return `UID ${uid.slice(0, 8)}…`;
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
 * Permanently deletes a wish and its lantern across any sky (admin moderation only).
 * Enforced server-side by Firestore security rules (`isAdmin()`).
 */
export async function deleteWishAsAdmin(skyId: string, rocketId: string): Promise<void> {
  const services = getFirebaseServices();
  if (!services || !isFirebaseConfigured()) {
    throw new Error("Database connection unavailable.");
  }

  const batch = writeBatch(services.db);
  batch.delete(doc(services.db, "skies", skyId, "rockets", rocketId));
  batch.delete(doc(services.db, "skies", skyId, "wishes", rocketId));
  await batch.commit();
}

/**
 * Loads aggregated analytics and moderation records for the website owner admin console.
 * Access to /users, all /skies, and /wishes collectionGroup is strictly enforced by
 * `isAdmin()` in Firestore security rules.
 */
export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  const services = getFirebaseServices();
  if (!services || !isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }

  const nowMs = Date.now();
  const todayKey = getIstDateKey(nowMs);
  const warnings: string[] = [];

  const [usersRes, skiesRes, rocketsRes, wishesRes] = await Promise.allSettled([
    getDocs(collection(services.db, "users")),
    getDocs(collection(services.db, "skies")),
    getDocs(collectionGroup(services.db, "rockets")),
    getDocs(collectionGroup(services.db, "wishes")),
  ]);

  // 1. Registered Users
  const users: UserProfile[] = [];
  const userByUid = new Map<string, UserProfile>();
  if (usersRes.status === "fulfilled") {
    for (const d of usersRes.value.docs) {
      const data = d.data();
      const profile: UserProfile = {
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ""),
        displayName: String(data.displayName ?? "Unnamed User"),
        photoURL: String(data.photoURL ?? ""),
        createdAtMs: tsToMs(data.createdAt, 0),
        lastLoginAtMs: tsToMs(data.lastLoginAt, 0),
      };
      users.push(profile);
      userByUid.set(profile.uid, profile);
    }
  } else {
    warnings.push("Could not load /users. Publish the updated firestore.rules to track registrations.");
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
    warnings.push("Could not list /skies. Ensure your UID is in /admins and firestore.rules are published.");
  }

  // 3. Public Lantern Metadata (sender, color, reported, lit)
  interface RawRocket {
    id: string;
    skyId: string;
    nickname: string;
    color: FireworkColor;
    reported: boolean;
    lit: boolean;
    createdAtMs: number;
  }
  const rockets: RawRocket[] = [];
  const rocketByKey = new Map<string, RawRocket>();
  const wishCountBySky = new Map<string, number>();

  if (rocketsRes.status === "fulfilled") {
    for (const d of rocketsRes.value.docs) {
      const data = d.data();
      const skyId = d.ref.parent.parent?.id ?? "";
      const rocket: RawRocket = {
        id: d.id,
        skyId,
        nickname: String(data.nickname ?? "Friend"),
        color: (data.color as FireworkColor) ?? "violet",
        reported: Boolean(data.reported),
        lit: Boolean(data.lit),
        createdAtMs: tsToMs(data.createdAt, 0),
      };
      rockets.push(rocket);
      rocketByKey.set(`${skyId}::${d.id}`, rocket);
      if (skyId) {
        wishCountBySky.set(skyId, (wishCountBySky.get(skyId) ?? 0) + 1);
      }
    }
  } else {
    warnings.push(
      "Could not load lanterns across skies. Publish the updated firestore.rules & firestore.indexes.json."
    );
  }

  // 4. Wish Message Text (admin-only moderation read)
  interface RawWish {
    id: string;
    skyId: string;
    message: string;
    ownerUid: string;
    createdAtMs: number;
  }
  const wishByKey = new Map<string, RawWish>();
  let wishesReadable = false;

  if (wishesRes.status === "fulfilled") {
    wishesReadable = true;
    for (const d of wishesRes.value.docs) {
      const data = d.data();
      const skyId = d.ref.parent.parent?.id ?? "";
      wishByKey.set(`${skyId}::${d.id}`, {
        id: d.id,
        skyId,
        message: String(data.message ?? ""),
        ownerUid: String(data.ownerUid ?? ""),
        createdAtMs: tsToMs(data.createdAt, 0),
      });
    }
  } else {
    warnings.push(
      "Could not load wish messages for moderation. Publish the updated firestore.rules (admin collectionGroup rule for /wishes)."
    );
  }

  // Helper to resolve owner display name/email cleanly
  const resolveOwner = (uid: string) => {
    const profile = userByUid.get(uid);
    if (profile) {
      return {
        name: profile.displayName || profile.email || shortUid(uid),
        email: profile.email || undefined,
      };
    }
    return {
      name: shortUid(uid),
      email: undefined,
    };
  };

  // Join rockets + wishes into unified moderation records
  const joinedKeys = new Set<string>([
    ...rocketByKey.keys(),
    ...wishByKey.keys(),
  ]);

  const wishRecords: AdminWishRecord[] = [];
  for (const key of joinedKeys) {
    const rocket = rocketByKey.get(key);
    const wish = wishByKey.get(key);
    const skyId = rocket?.skyId || wish?.skyId || "";
    const id = rocket?.id || wish?.id || key;
    const sky = skyById.get(skyId);
    const recipientUid = sky?.ownerUid || wish?.ownerUid || "";
    const owner = resolveOwner(recipientUid);

    wishRecords.push({
      id,
      skyId,
      skyName: sky?.name ?? (skyId ? `Deleted sky (${skyId.slice(0, 8)}…)` : "Unknown sky"),
      skyDeleted: !sky,
      shareCode: sky?.shareCode,
      senderNickname: rocket?.nickname ?? "Unknown sender",
      recipientUid,
      recipientName: owner.name,
      recipientEmail: owner.email,
      message: wish ? wish.message : wishesReadable ? "(No message document found)" : "(Publish updated rules to view)",
      color: rocket?.color ?? "violet",
      reported: Boolean(rocket?.reported),
      lit: Boolean(rocket?.lit),
      createdAtMs: rocket?.createdAtMs || wish?.createdAtMs || 0,
    });
  }

  wishRecords.sort((a, b) => {
    if (a.reported !== b.reported) return a.reported ? -1 : 1;
    return b.createdAtMs - a.createdAtMs;
  });

  const reportedCount = wishRecords.filter((w) => w.reported).length;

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
  for (const w of wishRecords) {
    if (w.createdAtMs <= 0) continue;
    const key = getIstDateKey(w.createdAtMs);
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

  // Unified chronological Website Activity feed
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
      const owner = resolveOwner(s.ownerUid);
      activity.push({
        id: `sky_${s.id}`,
        type: "sky",
        title: `Sky "${s.name}" created by ${owner.name}`,
        subtitle: [
          owner.email,
          s.shareCode ? `Code ${s.shareCode}` : "Direct link",
        ]
          .filter(Boolean)
          .join(" · "),
        timestampMs: s.createdAtMs,
      });
    }
  }

  for (const w of wishRecords) {
    if (w.createdAtMs > 0) {
      const snippet =
        w.message.length > 72 ? `${w.message.slice(0, 72)}…` : w.message;
      activity.push({
        id: `wish_${w.skyId}_${w.id}`,
        type: "wish",
        title: `${w.senderNickname} → ${w.recipientName} (${w.skyName})`,
        subtitle: `"${snippet}"`,
        timestampMs: w.createdAtMs,
        color: w.color,
      });
    }
  }

  activity.sort((a, b) => b.timestampMs - a.timestampMs);

  // Top skies by wish count, including creator name/email
  const topSkies: TopSkySummary[] = [...skies]
    .map((s) => {
      const owner = resolveOwner(s.ownerUid);
      return {
        id: s.id,
        name: s.name,
        ownerUid: s.ownerUid,
        ownerName: owner.name,
        ownerEmail: owner.email,
        shareCode: s.shareCode,
        wishCount: wishCountBySky.get(s.id) ?? 0,
        createdAtMs: s.createdAtMs,
      };
    })
    .sort((a, b) => b.wishCount - a.wishCount || b.createdAtMs - a.createdAtMs)
    .slice(0, 8);

  return {
    totalUsers: users.length,
    totalSkies: skies.length,
    totalWishes: wishRecords.length,
    reportedCount,
    usersToday,
    skiesToday,
    wishesToday,
    dailyMetrics,
    recentUsers,
    recentActivity: activity.slice(0, 30),
    topSkies,
    wishes: wishRecords,
    warnings,
    fetchedAtMs: nowMs,
  };
}
