import type { User } from "firebase/auth";
import {
  collection,
  collectionGroup,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { getFirebaseServices } from "./firebase/client";
import { isFirebaseConfigured } from "./firebase/config";
import type {
  ActivityEvent,
  ActivityType,
  AdminAnalyticsData,
  AdminModerationRecord,
  AdminSkyRecord,
  AdminSummaryStats,
  DailyMetricPoint,
  FireworkColor,
  PagedResult,
  UserProfile,
} from "./types";

export const ADMIN_PAGE_SIZE = 25;
export const ADMIN_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const IST_TIMEZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // IST has no DST
const ANALYTICS_DAYS = 14;

interface CacheEntry<T> {
  data: T;
  fetchedAtMs: number;
}

interface PagedCache<T> {
  items: T[];
  cursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  fetchedAtMs: number;
  warning?: string;
}

// ---------------------------------------------------------------------------
// Module-level 5-minute in-memory cache + in-flight request deduplication
// ---------------------------------------------------------------------------
let summaryCache: CacheEntry<Omit<AdminSummaryStats, "fromCache">> | null = null;
let analyticsCache: CacheEntry<Omit<AdminAnalyticsData, "fromCache">> | null = null;
let usersPageCache: PagedCache<UserProfile & { skyCount: number | null }> | null = null;
let skiesPageCache: PagedCache<AdminSkyRecord> | null = null;
const moderationPageCache = new Map<"all" | "reported", PagedCache<AdminModerationRecord>>();

const adminCheckCache = new Map<string, boolean>();
const userLookupCache = new Map<string, CacheEntry<UserProfile | null>>();
const skyLookupCache = new Map<
  string,
  CacheEntry<{ id: string; name: string; ownerUid: string; shareCode?: string } | null>
>();
const wishMessageCache = new Map<string, CacheEntry<string>>();
const inFlight = new Map<string, Promise<unknown>>();
const syncedProfilesInSession = new Set<string>();

function isFresh(fetchedAtMs: number): boolean {
  return Date.now() - fetchedAtMs < ADMIN_CACHE_TTL_MS;
}

function dedupe<T>(key: string, factory: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key);
  if (existing) return existing as Promise<T>;
  const promise = factory().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, promise);
  return promise;
}

/**
 * Clears all cached admin data (call on sign-out or account switch).
 */
export function clearAdminCache(): void {
  summaryCache = null;
  analyticsCache = null;
  usersPageCache = null;
  skiesPageCache = null;
  moderationPageCache.clear();
  adminCheckCache.clear();
  userLookupCache.clear();
  skyLookupCache.clear();
  wishMessageCache.clear();
  inFlight.clear();
}

function tsToMs(value: unknown, fallback = 0): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === "number") return value;
  if (value && typeof (value as { toMillis?: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return fallback;
}

function shortUid(uid: string): string {
  if (!uid) return "Unknown user";
  return `UID ${uid.slice(0, 8)}…`;
}

/**
 * Computes exact UTC start/end timestamps for the IST calendar day containing `refMs`.
 */
function getIstDayBounds(refMs: number): {
  startMs: number;
  endMs: number;
  dateKey: string;
  label: string;
} {
  const shifted = new Date(refMs + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = shifted.getUTCMonth();
  const d = shifted.getUTCDate();
  const startMs = Date.UTC(y, m, d, 0, 0, 0, 0) - IST_OFFSET_MS;
  const endMs = startMs + 86_400_000;
  const dateKey = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const label = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    month: "short",
    day: "numeric",
  }).format(new Date(refMs));
  return { startMs, endMs, dateKey, label };
}

const PROFILE_SYNC_STORAGE_PREFIX = "mw_profile_sync_v1_";
const PROFILE_LOGIN_REFRESH_MS = 6 * 60 * 60 * 1000; // 6 hours

interface ProfileSyncMarker {
  email: string;
  displayName: string;
  photoURL: string;
  syncedAtMs: number;
}

function readProfileSyncMarker(uid: string): ProfileSyncMarker | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${PROFILE_SYNC_STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ProfileSyncMarker>;
    if (
      typeof parsed.email === "string" &&
      typeof parsed.displayName === "string" &&
      typeof parsed.photoURL === "string" &&
      typeof parsed.syncedAtMs === "number"
    ) {
      return parsed as ProfileSyncMarker;
    }
  } catch {
    // Ignore storage read errors.
  }
  return null;
}

function writeProfileSyncMarker(uid: string, marker: ProfileSyncMarker): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${PROFILE_SYNC_STORAGE_PREFIX}${uid}`,
      JSON.stringify(marker)
    );
  } catch {
    // Ignore storage quota errors.
  }
}

// ---------------------------------------------------------------------------
// Auth & User Profile Tracking
// ---------------------------------------------------------------------------
export async function upsertUserProfile(
  user: User,
  options?: { force?: boolean; displayName?: string }
): Promise<void> {
  if (!isFirebaseConfigured()) return;

  const email = (user.email ?? "").slice(0, 254);
  const displayName =
    (options?.displayName ?? user.displayName ?? "Midnight User")
      .trim()
      .slice(0, 120) || "Midnight User";
  const photoURL = (user.photoURL ?? "").slice(0, 500);
  const nowMs = Date.now();

  if (!options?.force) {
    if (syncedProfilesInSession.has(user.uid)) {
      const marker = readProfileSyncMarker(user.uid);
      if (
        !marker ||
        (marker.email === email &&
          marker.displayName === displayName &&
          marker.photoURL === photoURL &&
          nowMs - marker.syncedAtMs < PROFILE_LOGIN_REFRESH_MS)
      ) {
        return;
      }
    } else {
      const marker = readProfileSyncMarker(user.uid);
      if (
        marker &&
        marker.email === email &&
        marker.displayName === displayName &&
        marker.photoURL === photoURL &&
        nowMs - marker.syncedAtMs < PROFILE_LOGIN_REFRESH_MS
      ) {
        syncedProfilesInSession.add(user.uid);
        return;
      }
    }
  }

  return dedupe(`upsertProfile:${user.uid}:${email}:${displayName}:${photoURL}`, async () => {
    const services = getFirebaseServices();
    if (!services) return;

    const userRef = doc(services.db, "users", user.uid);
    const existing = await getDoc(userRef);

    if (existing.exists()) {
      const data = existing.data();
      const existingEmail = String(data?.email ?? "");
      const existingDisplayName = String(data?.displayName ?? "");
      const existingPhotoURL = String(data?.photoURL ?? "");
      const existingCreatedAtMs = tsToMs(data?.createdAt, nowMs);
      const existingLastLoginMs = tsToMs(data?.lastLoginAt, 0);

      const fieldsChanged =
        existingEmail !== email ||
        existingDisplayName !== displayName ||
        existingPhotoURL !== photoURL;
      const loginStale =
        existingLastLoginMs <= 0 ||
        nowMs - existingLastLoginMs >= PROFILE_LOGIN_REFRESH_MS;

      if (!fieldsChanged && !loginStale) {
        const effectiveSyncMs = existingLastLoginMs || nowMs;
        syncedProfilesInSession.add(user.uid);
        writeProfileSyncMarker(user.uid, {
          email,
          displayName,
          photoURL,
          syncedAtMs: effectiveSyncMs,
        });
        userLookupCache.set(user.uid, {
          data: {
            uid: user.uid,
            email,
            displayName,
            photoURL,
            createdAtMs: existingCreatedAtMs,
            lastLoginAtMs: effectiveSyncMs,
          },
          fetchedAtMs: nowMs,
        });
        return;
      }

      await updateDoc(userRef, {
        email,
        displayName,
        photoURL,
        lastLoginAt: serverTimestamp(),
      });

      syncedProfilesInSession.add(user.uid);
      writeProfileSyncMarker(user.uid, {
        email,
        displayName,
        photoURL,
        syncedAtMs: nowMs,
      });
      userLookupCache.set(user.uid, {
        data: {
          uid: user.uid,
          email,
          displayName,
          photoURL,
          createdAtMs: existingCreatedAtMs,
          lastLoginAtMs: nowMs,
        },
        fetchedAtMs: nowMs,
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

    syncedProfilesInSession.add(user.uid);
    writeProfileSyncMarker(user.uid, {
      email,
      displayName,
      photoURL,
      syncedAtMs: nowMs,
    });
    userLookupCache.set(user.uid, {
      data: {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        createdAtMs: nowMs,
        lastLoginAtMs: nowMs,
      },
      fetchedAtMs: nowMs,
    });
  });
}

export async function checkIsAdmin(uid: string): Promise<boolean> {
  if (!isFirebaseConfigured() || !uid) return false;
  if (adminCheckCache.has(uid)) {
    return adminCheckCache.get(uid) ?? false;
  }
  return dedupe(`isAdmin:${uid}`, async () => {
    const services = getFirebaseServices();
    if (!services) return false;
    try {
      const snap = await getDoc(doc(services.db, "admins", uid));
      const allowed = snap.exists();
      adminCheckCache.set(uid, allowed);
      return allowed;
    } catch {
      return false;
    }
  });
}

// ---------------------------------------------------------------------------
// Cached single-doc resolvers (prevent duplicate getDoc reads across rows)
// ---------------------------------------------------------------------------
async function resolveUsersBatch(uids: string[]): Promise<Map<string, UserProfile | null>> {
  const unique = Array.from(new Set(uids.filter(Boolean)));
  const result = new Map<string, UserProfile | null>();
  const toFetch: string[] = [];

  for (const uid of unique) {
    const cached = userLookupCache.get(uid);
    if (cached && isFresh(cached.fetchedAtMs)) {
      result.set(uid, cached.data);
    } else {
      toFetch.push(uid);
    }
  }

  const services = getFirebaseServices();
  if (services && toFetch.length > 0) {
    await Promise.allSettled(
      toFetch.map(async (uid) => {
        const snap = await getDoc(doc(services.db, "users", uid));
        const profile: UserProfile | null = snap.exists()
          ? {
              uid: String(snap.data().uid ?? snap.id),
              email: String(snap.data().email ?? ""),
              displayName: String(snap.data().displayName ?? "Unnamed User"),
              photoURL: String(snap.data().photoURL ?? ""),
              createdAtMs: tsToMs(snap.data().createdAt, 0),
              lastLoginAtMs: tsToMs(snap.data().lastLoginAt, 0),
            }
          : null;
        userLookupCache.set(uid, { data: profile, fetchedAtMs: Date.now() });
        result.set(uid, profile);
      })
    );
  }

  for (const uid of unique) {
    if (!result.has(uid)) {
      result.set(uid, null);
    }
  }
  return result;
}

async function resolveSkiesBatch(
  skyIds: string[]
): Promise<Map<string, { id: string; name: string; ownerUid: string; shareCode?: string } | null>> {
  const unique = Array.from(new Set(skyIds.filter(Boolean)));
  const result = new Map<
    string,
    { id: string; name: string; ownerUid: string; shareCode?: string } | null
  >();
  const toFetch: string[] = [];

  for (const skyId of unique) {
    const cached = skyLookupCache.get(skyId);
    if (cached && isFresh(cached.fetchedAtMs)) {
      result.set(skyId, cached.data);
    } else {
      toFetch.push(skyId);
    }
  }

  const services = getFirebaseServices();
  if (services && toFetch.length > 0) {
    await Promise.allSettled(
      toFetch.map(async (skyId) => {
        const snap = await getDoc(doc(services.db, "skies", skyId));
        const sky = snap.exists()
          ? {
              id: snap.id,
              name: String(snap.data().name ?? "Untitled Sky"),
              ownerUid: String(snap.data().ownerUid ?? ""),
              shareCode:
                typeof snap.data().shareCode === "string"
                  ? snap.data().shareCode
                  : undefined,
            }
          : null;
        skyLookupCache.set(skyId, { data: sky, fetchedAtMs: Date.now() });
        result.set(skyId, sky);
      })
    );
  }

  for (const skyId of unique) {
    if (!result.has(skyId)) {
      result.set(skyId, null);
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// 1. Summary KPIs via getCountFromServer() (~7 aggregate reads total!)
// ---------------------------------------------------------------------------
export async function fetchAdminSummary(options?: {
  force?: boolean;
}): Promise<AdminSummaryStats> {
  const force = options?.force === true;
  if (!force && summaryCache && isFresh(summaryCache.fetchedAtMs)) {
    return { ...summaryCache.data, fromCache: true };
  }

  return dedupe("summary", async () => {
    const services = getFirebaseServices();
    if (!services || !isFirebaseConfigured()) {
      throw new Error("Firebase is not configured.");
    }

    const nowMs = Date.now();
    const { startMs, endMs } = getIstDayBounds(nowMs);
    const startTs = Timestamp.fromMillis(startMs);
    const endTs = Timestamp.fromMillis(endMs);
    const warnings: string[] = [];

    const usersCol = collection(services.db, "users");
    const skiesCol = collection(services.db, "skies");
    const rocketsGroup = collectionGroup(services.db, "rockets");

    const [
      totalUsersRes,
      totalSkiesRes,
      totalWishesRes,
      reportedRes,
      usersTodayRes,
      skiesTodayRes,
      wishesTodayRes,
    ] = await Promise.allSettled([
      getCountFromServer(usersCol),
      getCountFromServer(skiesCol),
      getCountFromServer(rocketsGroup),
      getCountFromServer(query(rocketsGroup, where("reported", "==", true))),
      getCountFromServer(query(usersCol, where("createdAt", ">=", startTs), where("createdAt", "<", endTs))),
      getCountFromServer(query(skiesCol, where("createdAt", ">=", startTs), where("createdAt", "<", endTs))),
      getCountFromServer(query(rocketsGroup, where("createdAt", ">=", startTs), where("createdAt", "<", endTs))),
    ]);

    if (totalUsersRes.status === "rejected") {
      warnings.push("Could not aggregate /users count. Ensure updated firestore.rules are published.");
    }
    if (totalSkiesRes.status === "rejected") {
      warnings.push("Could not aggregate /skies count. Ensure your UID is in /admins.");
    }
    if (totalWishesRes.status === "rejected") {
      warnings.push("Could not aggregate wishes count. Deploy firestore.rules & firestore.indexes.json.");
    }

    const payload: Omit<AdminSummaryStats, "fromCache"> = {
      totalUsers: totalUsersRes.status === "fulfilled" ? totalUsersRes.value.data().count : 0,
      totalSkies: totalSkiesRes.status === "fulfilled" ? totalSkiesRes.value.data().count : 0,
      totalWishes: totalWishesRes.status === "fulfilled" ? totalWishesRes.value.data().count : 0,
      reportedCount: reportedRes.status === "fulfilled" ? reportedRes.value.data().count : 0,
      usersToday: usersTodayRes.status === "fulfilled" ? usersTodayRes.value.data().count : 0,
      skiesToday: skiesTodayRes.status === "fulfilled" ? skiesTodayRes.value.data().count : 0,
      wishesToday: wishesTodayRes.status === "fulfilled" ? wishesTodayRes.value.data().count : 0,
      fetchedAtMs: nowMs,
      warnings,
    };

    summaryCache = { data: payload, fetchedAtMs: nowMs };
    return { ...payload, fromCache: false };
  });
}

// ---------------------------------------------------------------------------
// 2. Date-filtered 14-day Analytics via getCountFromServer() (lazy-loaded!)
// ---------------------------------------------------------------------------
export async function fetchAdminAnalytics(options?: {
  force?: boolean;
}): Promise<AdminAnalyticsData> {
  const force = options?.force === true;
  if (!force && analyticsCache && isFresh(analyticsCache.fetchedAtMs)) {
    return { ...analyticsCache.data, fromCache: true };
  }

  return dedupe("analytics", async () => {
    const services = getFirebaseServices();
    if (!services || !isFirebaseConfigured()) {
      throw new Error("Firebase is not configured.");
    }

    const nowMs = Date.now();
    const usersCol = collection(services.db, "users");
    const skiesCol = collection(services.db, "skies");
    const rocketsGroup = collectionGroup(services.db, "rockets");
    const warnings: string[] = [];

    const dayBounds = Array.from({ length: ANALYTICS_DAYS }, (_, idx) =>
      getIstDayBounds(nowMs - (ANALYTICS_DAYS - 1 - idx) * 86_400_000)
    );

    let failedCount = 0;
    const dailyMetrics: DailyMetricPoint[] = await Promise.all(
      dayBounds.map(async (day) => {
        const startTs = Timestamp.fromMillis(day.startMs);
        const endTs = Timestamp.fromMillis(day.endMs);
        const [uRes, sRes, wRes] = await Promise.allSettled([
          getCountFromServer(query(usersCol, where("createdAt", ">=", startTs), where("createdAt", "<", endTs))),
          getCountFromServer(query(skiesCol, where("createdAt", ">=", startTs), where("createdAt", "<", endTs))),
          getCountFromServer(query(rocketsGroup, where("createdAt", ">=", startTs), where("createdAt", "<", endTs))),
        ]);
        if (uRes.status === "rejected" || sRes.status === "rejected" || wRes.status === "rejected") {
          failedCount += 1;
        }
        return {
          dateKey: day.dateKey,
          label: day.label,
          registrations: uRes.status === "fulfilled" ? uRes.value.data().count : 0,
          skies: sRes.status === "fulfilled" ? sRes.value.data().count : 0,
          wishes: wRes.status === "fulfilled" ? wRes.value.data().count : 0,
        };
      })
    );

    if (failedCount > 0) {
      warnings.push(
        "Some daily count queries failed. Ensure firestore.rules and firestore.indexes.json are deployed."
      );
    }

    const payload: Omit<AdminAnalyticsData, "fromCache"> = {
      dailyMetrics,
      fetchedAtMs: nowMs,
      warnings,
    };
    analyticsCache = { data: payload, fetchedAtMs: nowMs };
    return { ...payload, fromCache: false };
  });
}

// ---------------------------------------------------------------------------
// 3. Cursor-paginated Registered Users (25 records per page)
// ---------------------------------------------------------------------------
export async function fetchUsersPage(options?: {
  loadMore?: boolean;
  force?: boolean;
}): Promise<PagedResult<UserProfile & { skyCount: number | null }>> {
  const loadMore = options?.loadMore === true;
  const force = options?.force === true;

  if (!loadMore && !force && usersPageCache && isFresh(usersPageCache.fetchedAtMs)) {
    return {
      items: usersPageCache.items,
      hasMore: usersPageCache.hasMore,
      fetchedAtMs: usersPageCache.fetchedAtMs,
      fromCache: true,
      warning: usersPageCache.warning,
    };
  }

  return dedupe(`usersPage:${loadMore ? "more" : "first"}`, async () => {
    const services = getFirebaseServices();
    if (!services || !isFirebaseConfigured()) {
      throw new Error("Firebase is not configured.");
    }

    const constraints: QueryConstraint[] = [
      orderBy("createdAt", "desc"),
      limit(ADMIN_PAGE_SIZE),
    ];
    if (loadMore && usersPageCache?.cursor) {
      constraints.push(startAfter(usersPageCache.cursor));
    }

    const snap = await getDocs(query(collection(services.db, "users"), ...constraints));
    const nowMs = Date.now();

    const pageProfiles: UserProfile[] = snap.docs.map((d) => {
      const data = d.data();
      const profile: UserProfile = {
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ""),
        displayName: String(data.displayName ?? "Unnamed User"),
        photoURL: String(data.photoURL ?? ""),
        createdAtMs: tsToMs(data.createdAt, 0),
        lastLoginAtMs: tsToMs(data.lastLoginAt, 0),
      };
      userLookupCache.set(profile.uid, { data: profile, fetchedAtMs: nowMs });
      return profile;
    });

    // Aggregate sky count per loaded user (1 tiny count read each, never downloads skies)
    const skyCounts = await Promise.allSettled(
      pageProfiles.map((u) =>
        getCountFromServer(query(collection(services.db, "skies"), where("ownerUid", "==", u.uid)))
      )
    );

    const nextRows = pageProfiles.map((u, idx) => ({
      ...u,
      skyCount:
        skyCounts[idx].status === "fulfilled" ? skyCounts[idx].value.data().count : null,
    }));

    const merged = loadMore && usersPageCache ? [...usersPageCache.items, ...nextRows] : nextRows;
    const cursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    const hasMore = snap.docs.length === ADMIN_PAGE_SIZE;

    usersPageCache = { items: merged, cursor, hasMore, fetchedAtMs: nowMs };
    return { items: merged, hasMore, fetchedAtMs: nowMs, fromCache: false };
  });
}

// ---------------------------------------------------------------------------
// 4. Cursor-paginated Skies & Creators (25 records per page)
// ---------------------------------------------------------------------------
export async function fetchSkiesPage(options?: {
  loadMore?: boolean;
  force?: boolean;
}): Promise<PagedResult<AdminSkyRecord>> {
  const loadMore = options?.loadMore === true;
  const force = options?.force === true;

  if (!loadMore && !force && skiesPageCache && isFresh(skiesPageCache.fetchedAtMs)) {
    return {
      items: skiesPageCache.items,
      hasMore: skiesPageCache.hasMore,
      fetchedAtMs: skiesPageCache.fetchedAtMs,
      fromCache: true,
      warning: skiesPageCache.warning,
    };
  }

  return dedupe(`skiesPage:${loadMore ? "more" : "first"}`, async () => {
    const services = getFirebaseServices();
    if (!services || !isFirebaseConfigured()) {
      throw new Error("Firebase is not configured.");
    }

    const constraints: QueryConstraint[] = [
      orderBy("createdAt", "desc"),
      limit(ADMIN_PAGE_SIZE),
    ];
    if (loadMore && skiesPageCache?.cursor) {
      constraints.push(startAfter(skiesPageCache.cursor));
    }

    const snap = await getDocs(query(collection(services.db, "skies"), ...constraints));
    const nowMs = Date.now();

    const rawSkies = snap.docs.map((d) => {
      const data = d.data();
      const s = {
        id: d.id,
        name: String(data.name ?? "Untitled Sky"),
        ownerUid: String(data.ownerUid ?? ""),
        shareCode: typeof data.shareCode === "string" ? data.shareCode : undefined,
        createdAtMs: tsToMs(data.createdAt, 0),
      };
      skyLookupCache.set(s.id, {
        data: { id: s.id, name: s.name, ownerUid: s.ownerUid, shareCode: s.shareCode },
        fetchedAtMs: nowMs,
      });
      return s;
    });

    const [ownersMap, wishCounts] = await Promise.all([
      resolveUsersBatch(rawSkies.map((s) => s.ownerUid)),
      Promise.allSettled(
        rawSkies.map((s) =>
          getCountFromServer(collection(services.db, "skies", s.id, "rockets"))
        )
      ),
    ]);

    const nextRows: AdminSkyRecord[] = rawSkies.map((s, idx) => {
      const owner = ownersMap.get(s.ownerUid);
      return {
        ...s,
        ownerName: owner?.displayName || owner?.email || shortUid(s.ownerUid),
        ownerEmail: owner?.email || undefined,
        wishCount:
          wishCounts[idx].status === "fulfilled" ? wishCounts[idx].value.data().count : null,
      };
    });

    const merged = loadMore && skiesPageCache ? [...skiesPageCache.items, ...nextRows] : nextRows;
    const cursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    const hasMore = snap.docs.length === ADMIN_PAGE_SIZE;

    skiesPageCache = { items: merged, cursor, hasMore, fetchedAtMs: nowMs };
    return { items: merged, hasMore, fetchedAtMs: nowMs, fromCache: false };
  });
}

// ---------------------------------------------------------------------------
// 5. Cursor-paginated Wishes Moderation (public /rockets metadata ONLY first!)
//    Server-side `reported == true` filter; private /wishes fetched ON DEMAND.
// ---------------------------------------------------------------------------
export async function fetchModerationPage(options?: {
  reportedOnly?: boolean;
  loadMore?: boolean;
  force?: boolean;
}): Promise<PagedResult<AdminModerationRecord>> {
  const reportedOnly = options?.reportedOnly === true;
  const loadMore = options?.loadMore === true;
  const force = options?.force === true;
  const cacheKey: "all" | "reported" = reportedOnly ? "reported" : "all";
  const existingCache = moderationPageCache.get(cacheKey);

  if (!loadMore && !force && existingCache && isFresh(existingCache.fetchedAtMs)) {
    return {
      items: existingCache.items,
      hasMore: existingCache.hasMore,
      fetchedAtMs: existingCache.fetchedAtMs,
      fromCache: true,
      warning: existingCache.warning,
    };
  }

  return dedupe(`modPage:${cacheKey}:${loadMore ? "more" : "first"}`, async () => {
    const services = getFirebaseServices();
    if (!services || !isFirebaseConfigured()) {
      throw new Error("Firebase is not configured.");
    }

    const constraints: QueryConstraint[] = [];
    if (reportedOnly) {
      constraints.push(where("reported", "==", true));
    }
    constraints.push(orderBy("createdAt", "desc"), limit(ADMIN_PAGE_SIZE));
    if (loadMore && existingCache?.cursor) {
      constraints.push(startAfter(existingCache.cursor));
    }

    const snap = await getDocs(query(collectionGroup(services.db, "rockets"), ...constraints));
    const nowMs = Date.now();

    const rawRockets = snap.docs.map((d) => {
      const data = d.data();
      const skyId = d.ref.parent.parent?.id ?? "";
      return {
        id: d.id,
        skyId,
        nickname: String(data.nickname ?? "Friend"),
        color: (data.color as FireworkColor) ?? "violet",
        reported: Boolean(data.reported),
        lit: Boolean(data.lit),
        createdAtMs: tsToMs(data.createdAt, 0),
      };
    });

    const skiesMap = await resolveSkiesBatch(rawRockets.map((r) => r.skyId));
    const ownerUids = Array.from(skiesMap.values())
      .map((s) => s?.ownerUid ?? "")
      .filter(Boolean);
    const ownersMap = await resolveUsersBatch(ownerUids);

    const nextRows: AdminModerationRecord[] = rawRockets.map((r) => {
      const sky = skiesMap.get(r.skyId);
      const recipientUid = sky?.ownerUid ?? "";
      const owner = recipientUid ? ownersMap.get(recipientUid) : null;
      const msgCache = wishMessageCache.get(`${r.skyId}::${r.id}`);
      const cachedMessage = msgCache && isFresh(msgCache.fetchedAtMs) ? msgCache.data : undefined;

      return {
        id: r.id,
        skyId: r.skyId,
        skyName: sky?.name ?? (r.skyId ? `Deleted sky (${r.skyId.slice(0, 8)}…)` : "Unknown sky"),
        skyDeleted: !sky,
        shareCode: sky?.shareCode,
        senderNickname: r.nickname,
        recipientUid,
        recipientName: owner?.displayName || owner?.email || shortUid(recipientUid),
        recipientEmail: owner?.email || undefined,
        color: r.color,
        reported: r.reported,
        lit: r.lit,
        createdAtMs: r.createdAtMs,
        message: cachedMessage,
      };
    });

    const merged = loadMore && existingCache ? [...existingCache.items, ...nextRows] : nextRows;
    const cursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    const hasMore = snap.docs.length === ADMIN_PAGE_SIZE;

    moderationPageCache.set(cacheKey, {
      items: merged,
      cursor,
      hasMore,
      fetchedAtMs: nowMs,
    });
    return { items: merged, hasMore, fetchedAtMs: nowMs, fromCache: false };
  });
}

/**
 * Fetches ONE private wish message strictly on-demand for admin moderation (1 read, cached 5m).
 */
export async function fetchWishMessageOnDemand(
  skyId: string,
  rocketId: string
): Promise<string> {
  const key = `${skyId}::${rocketId}`;
  const cached = wishMessageCache.get(key);
  if (cached && isFresh(cached.fetchedAtMs)) {
    return cached.data;
  }

  return dedupe(`wishMsg:${key}`, async () => {
    const services = getFirebaseServices();
    if (!services || !isFirebaseConfigured()) {
      throw new Error("Database connection unavailable.");
    }

    const snap = await getDoc(doc(services.db, "skies", skyId, "wishes", rocketId));
    const message = snap.exists()
      ? String(snap.data().message ?? "(Empty message)")
      : "(No message document found)";

    wishMessageCache.set(key, { data: message, fetchedAtMs: Date.now() });

    // Patch cached moderation lists cleanly so switching tabs keeps revealed messages
    for (const [, cache] of moderationPageCache) {
      cache.items = cache.items.map((item) =>
        item.skyId === skyId && item.id === rocketId ? { ...item, message } : item
      );
    }
    return message;
  });
}

/**
 * Permanently deletes a wish + lantern across any sky and updates caches without re-querying.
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

  const wasReported =
    moderationPageCache
      .get("all")
      ?.items.find((i) => i.skyId === skyId && i.id === rocketId)?.reported ??
    moderationPageCache
      .get("reported")
      ?.items.some((i) => i.skyId === skyId && i.id === rocketId) ??
    false;

  wishMessageCache.delete(`${skyId}::${rocketId}`);
  for (const [, cache] of moderationPageCache) {
    cache.items = cache.items.filter((i) => !(i.skyId === skyId && i.id === rocketId));
  }
  if (summaryCache) {
    summaryCache.data = {
      ...summaryCache.data,
      totalWishes: Math.max(0, summaryCache.data.totalWishes - 1),
      reportedCount: wasReported
        ? Math.max(0, summaryCache.data.reportedCount - 1)
        : summaryCache.data.reportedCount,
    };
  }
  if (skiesPageCache) {
    skiesPageCache.items = skiesPageCache.items.map((s) =>
      s.id === skyId && s.wishCount !== null
        ? { ...s, wishCount: Math.max(0, s.wishCount - 1) }
        : s
    );
  }
}

// ---------------------------------------------------------------------------
// 6. Paginated Website Activity built lazily from the 3 cursor-paged streams
// ---------------------------------------------------------------------------
export async function fetchActivityPage(options?: {
  filter?: "all" | ActivityType;
  loadMore?: boolean;
  force?: boolean;
}): Promise<PagedResult<ActivityEvent>> {
  const filter = options?.filter ?? "all";
  const loadMore = options?.loadMore === true;
  const force = options?.force === true;

  const needUsers = filter === "all" || filter === "registration";
  const needSkies = filter === "all" || filter === "sky";
  const needWishes = filter === "all" || filter === "wish";

  const [uRes, sRes, wRes] = await Promise.all([
    needUsers ? fetchUsersPage({ loadMore, force }) : Promise.resolve(null),
    needSkies ? fetchSkiesPage({ loadMore, force }) : Promise.resolve(null),
    needWishes ? fetchModerationPage({ reportedOnly: false, loadMore, force }) : Promise.resolve(null),
  ]);

  const events: ActivityEvent[] = [];

  if (uRes) {
    for (const u of uRes.items) {
      if (u.createdAtMs > 0) {
        events.push({
          id: `reg_${u.uid}`,
          type: "registration",
          title: u.displayName || "New user registered",
          subtitle: u.email ? `Joined with ${u.email}` : "Signed in with Google",
          timestampMs: u.createdAtMs,
        });
      }
    }
  }

  if (sRes) {
    for (const s of sRes.items) {
      if (s.createdAtMs > 0) {
        events.push({
          id: `sky_${s.id}`,
          type: "sky",
          title: `Sky "${s.name}" created by ${s.ownerName}`,
          subtitle: [
            s.ownerEmail,
            s.shareCode ? `Code ${s.shareCode}` : "Direct link",
          ]
            .filter(Boolean)
            .join(" · "),
          timestampMs: s.createdAtMs,
        });
      }
    }
  }

  if (wRes) {
    for (const w of wRes.items) {
      if (w.createdAtMs > 0) {
        events.push({
          id: `wish_${w.skyId}_${w.id}`,
          type: "wish",
          title: `${w.senderNickname} → ${w.recipientName} (${w.skyName})`,
          subtitle: w.message
            ? `"${w.message.length > 72 ? `${w.message.slice(0, 72)}…` : w.message}"`
            : "Wish message sealed (click Moderation tab to inspect)",
          timestampMs: w.createdAtMs,
          color: w.color,
        });
      }
    }
  }

  events.sort((a, b) => b.timestampMs - a.timestampMs);

  const hasMore = Boolean(uRes?.hasMore || sRes?.hasMore || wRes?.hasMore);
  const fromCache =
    (uRes ? uRes.fromCache : true) &&
    (sRes ? sRes.fromCache : true) &&
    (wRes ? wRes.fromCache : true);
  const fetchedAtMs = Math.max(
    uRes?.fetchedAtMs ?? 0,
    sRes?.fetchedAtMs ?? 0,
    wRes?.fetchedAtMs ?? 0,
    Date.now()
  );

  return {
    items: events,
    hasMore,
    fetchedAtMs,
    fromCache,
  };
}
