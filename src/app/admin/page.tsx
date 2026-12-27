"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  ChevronDown,
  CloudMoon,
  Database,
  Eye,
  Flag,
  Flame,
  Info,
  LogOut,
  MessageSquareWarning,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { ActivityOverviewChart, DailyRegistrationsChart } from "@/components/AdminCharts";
import { AuthCard, EmailVerificationCard } from "@/components/AuthCard";
import { BrandLogo } from "@/components/BrandLogo";
import { CitySkyline } from "@/components/CitySkyline";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import {
  ADMIN_PAGE_SIZE,
  checkIsAdmin,
  clearAdminCache,
  deleteWishAsAdmin,
  fetchActivityPage,
  fetchAdminAnalytics,
  fetchAdminSummary,
  fetchModerationPage,
  fetchSkiesPage,
  fetchUsersPage,
  fetchWishMessageOnDemand,
  upsertUserProfile,
} from "@/lib/adminRepository";
import { needsEmailVerification } from "@/lib/auth";
import { COLOR_MAP } from "@/lib/constants";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { formatRelativeTime } from "@/lib/time";
import type {
  ActivityEvent,
  ActivityType,
  AdminAnalyticsData,
  AdminModerationRecord,
  AdminSkyRecord,
  AdminSummaryStats,
  UserProfile,
} from "@/lib/types";

type AdminTab = "overview" | "analytics" | "moderation" | "users" | "skies" | "activity";
type ActivityFilter = "all" | ActivityType;

function formatDateTimeIst(ms: number): string {
  if (!ms) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim() || "U";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function AdminDashboardPage() {
  const configured = isFirebaseConfigured();

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!configured);
  const [emailVerified, setEmailVerified] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [error, setError] = useState<string | null>(null);

  // Summary KPI state (lightweight getCountFromServer() — ~7 reads)
  const [summary, setSummary] = useState<AdminSummaryStats | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  // Lazy Analytics state (14-day date-filtered aggregations)
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Lazy paginated Users state (25 per page)
  const [users, setUsers] = useState<Array<UserProfile & { skyCount: number | null }>>([]);
  const [usersHasMore, setUsersHasMore] = useState(false);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Lazy paginated Skies state (25 per page)
  const [skies, setSkies] = useState<AdminSkyRecord[]>([]);
  const [skiesHasMore, setSkiesHasMore] = useState(false);
  const [skiesLoaded, setSkiesLoaded] = useState(false);
  const [loadingSkies, setLoadingSkies] = useState(false);

  // Lazy paginated Moderation state (public metadata first; wish text ON DEMAND)
  const [reportedOnly, setReportedOnly] = useState(false);
  const [modItems, setModItems] = useState<AdminModerationRecord[]>([]);
  const [modHasMore, setModHasMore] = useState(false);
  const [modLoadedKey, setModLoadedKey] = useState<string | null>(null);
  const [loadingMod, setLoadingMod] = useState(false);
  const [wishSearch, setWishSearch] = useState("");
  const [revealingKey, setRevealingKey] = useState<string | null>(null);
  const [revealingPage, setRevealingPage] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  // Lazy paginated Activity state
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");
  const [activityItems, setActivityItems] = useState<ActivityEvent[]>([]);
  const [activityHasMore, setActivityHasMore] = useState(false);
  const [activityLoadedKey, setActivityLoadedKey] = useState<string | null>(null);
  const [loadingActivity, setLoadingActivity] = useState(false);

  // Track last updated status across active view
  const [lastUpdatedMs, setLastUpdatedMs] = useState<number | null>(null);
  const [lastFromCache, setLastFromCache] = useState(false);

  const authInitializedUidRef = useRef<string | null>(null);
  const failedTabsRef = useRef<Set<string>>(new Set());

  const loadSummary = useCallback(async (force = false) => {
    setLoadingSummary(true);
    setError(null);
    try {
      const res = await fetchAdminSummary({ force });
      setSummary(res);
      setLastUpdatedMs(res.fetchedAtMs);
      setLastFromCache(res.fromCache);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load summary stats.");
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const loadAnalytics = useCallback(async (force = false) => {
    if (!force) failedTabsRef.current.delete("analytics");
    setLoadingAnalytics(true);
    setError(null);
    try {
      const res = await fetchAdminAnalytics({ force });
      setAnalytics(res);
      setLastUpdatedMs(res.fetchedAtMs);
      setLastFromCache(res.fromCache);
    } catch (err) {
      failedTabsRef.current.add("analytics");
      setError(err instanceof Error ? err.message : "Could not load analytics.");
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  const loadUsers = useCallback(async (opts?: { loadMore?: boolean; force?: boolean }) => {
    setLoadingUsers(true);
    setError(null);
    try {
      const res = await fetchUsersPage(opts);
      failedTabsRef.current.delete("users");
      setUsers(res.items);
      setUsersHasMore(res.hasMore);
      setUsersLoaded(true);
      setLastUpdatedMs(res.fetchedAtMs);
      setLastFromCache(res.fromCache);
    } catch (err) {
      failedTabsRef.current.add("users");
      setUsersLoaded(true);
      setError(err instanceof Error ? err.message : "Could not load registered users.");
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const loadSkies = useCallback(async (opts?: { loadMore?: boolean; force?: boolean }) => {
    setLoadingSkies(true);
    setError(null);
    try {
      const res = await fetchSkiesPage(opts);
      failedTabsRef.current.delete("skies");
      setSkies(res.items);
      setSkiesHasMore(res.hasMore);
      setSkiesLoaded(true);
      setLastUpdatedMs(res.fetchedAtMs);
      setLastFromCache(res.fromCache);
    } catch (err) {
      failedTabsRef.current.add("skies");
      setSkiesLoaded(true);
      setError(err instanceof Error ? err.message : "Could not load skies.");
    } finally {
      setLoadingSkies(false);
    }
  }, []);

  const loadModeration = useCallback(
    async (opts?: { reported?: boolean; loadMore?: boolean; force?: boolean }) => {
      const useReported = opts?.reported ?? reportedOnly;
      const targetKey = useReported ? "reported" : "all";
      setLoadingMod(true);
      setError(null);
      try {
        const res = await fetchModerationPage({
          reportedOnly: useReported,
          loadMore: opts?.loadMore,
          force: opts?.force,
        });
        failedTabsRef.current.delete(`mod:${targetKey}`);
        setModItems(res.items);
        setModHasMore(res.hasMore);
        setModLoadedKey(targetKey);
        setLastUpdatedMs(res.fetchedAtMs);
        setLastFromCache(res.fromCache);
      } catch (err) {
        failedTabsRef.current.add(`mod:${targetKey}`);
        setModLoadedKey(targetKey);
        setModItems([]);
        setModHasMore(false);
        setError(
          err instanceof Error
            ? err.message
            : "Could not load moderation queue. Deploy firestore.indexes.json if using the Reported filter."
        );
      } finally {
        setLoadingMod(false);
      }
    },
    [reportedOnly]
  );

  const loadActivity = useCallback(
    async (opts?: { filter?: ActivityFilter; loadMore?: boolean; force?: boolean }) => {
      const useFilter = opts?.filter ?? activityFilter;
      setLoadingActivity(true);
      setError(null);
      try {
        const res = await fetchActivityPage({
          filter: useFilter,
          loadMore: opts?.loadMore,
          force: opts?.force,
        });
        failedTabsRef.current.delete(`activity:${useFilter}`);
        setActivityItems(res.items);
        setActivityHasMore(res.hasMore);
        setActivityLoadedKey(useFilter);
        setLastUpdatedMs(res.fetchedAtMs);
        setLastFromCache(res.fromCache);
      } catch (err) {
        failedTabsRef.current.add(`activity:${useFilter}`);
        setActivityLoadedKey(useFilter);
        setError(err instanceof Error ? err.message : "Could not load website activity.");
      } finally {
        setLoadingActivity(false);
      }
    },
    [activityFilter]
  );

  // Auth initialization — guarded against duplicate calls
  useEffect(() => {
    if (!configured) return;
    const services = getFirebaseServices();
    if (!services) return;

    const unsub = onAuthStateChanged(services.auth, async (nextUser) => {
      setUser(nextUser);
      const verified = nextUser ? !needsEmailVerification(nextUser) : false;
      setEmailVerified(verified);
      setAuthReady(true);

      if (!nextUser) {
        authInitializedUidRef.current = null;
        clearAdminCache();
        setIsAdmin(null);
        setSummary(null);
        setAnalytics(null);
        setUsers([]);
        setUsersLoaded(false);
        setSkies([]);
        setSkiesLoaded(false);
        setModItems([]);
        setModLoadedKey(null);
        setActivityItems([]);
        setActivityLoadedKey(null);
        return;
      }

      if (!verified) {
        authInitializedUidRef.current = null;
        setIsAdmin(null);
        return;
      }

      if (authInitializedUidRef.current === nextUser.uid) return;
      authInitializedUidRef.current = nextUser.uid;

      setIsAdmin(null);
      const allowed = await checkIsAdmin(nextUser.uid);
      setIsAdmin(allowed);
      if (allowed) {
        void upsertUserProfile(nextUser).catch(() => undefined);
        // Only fetch lightweight summary counts (~7 reads) on initial load!
        void loadSummary(false);
      }
    });

    return unsub;
  }, [configured, loadSummary]);

  // Trigger lazy fetches directly from event handlers (no cascading effect renders)
  const triggerTabLoad = useCallback(
    (tab: AdminTab, opts?: { reported?: boolean; filter?: ActivityFilter }) => {
      if (!isAdmin) return;
      if (tab === "analytics" && !analytics && !loadingAnalytics && !failedTabsRef.current.has("analytics")) {
        void loadAnalytics(false);
      } else if (tab === "users" && !usersLoaded && !loadingUsers && !failedTabsRef.current.has("users")) {
        void loadUsers({ force: false });
      } else if (tab === "skies" && !skiesLoaded && !loadingSkies && !failedTabsRef.current.has("skies")) {
        void loadSkies({ force: false });
      } else if (tab === "moderation") {
        const useReported = opts?.reported ?? reportedOnly;
        const targetKey = useReported ? "reported" : "all";
        if (modLoadedKey !== targetKey && !loadingMod) {
          void loadModeration({ reported: useReported, force: false });
        }
      } else if (tab === "activity") {
        const useFilter = opts?.filter ?? activityFilter;
        if (activityLoadedKey !== useFilter && !loadingActivity) {
          void loadActivity({ filter: useFilter, force: false });
        }
      }
    },
    [
      isAdmin,
      analytics,
      loadingAnalytics,
      usersLoaded,
      loadingUsers,
      skiesLoaded,
      loadingSkies,
      modLoadedKey,
      reportedOnly,
      loadingMod,
      activityLoadedKey,
      activityFilter,
      loadingActivity,
      loadAnalytics,
      loadUsers,
      loadSkies,
      loadModeration,
      loadActivity,
    ]
  );

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    triggerTabLoad(tab);
  };

  const handleToggleReported = () => {
    const next = !reportedOnly;
    setReportedOnly(next);
    if (isAdmin) {
      void loadModeration({ reported: next, force: false });
    }
  };

  const handleSelectActivityFilter = (filter: ActivityFilter) => {
    setActivityFilter(filter);
    if (isAdmin) {
      void loadActivity({ filter, force: false });
    }
  };

  const handleManualRefresh = async () => {
    if (!isAdmin) return;
    await loadSummary(true);
    if (activeTab === "analytics") await loadAnalytics(true);
    else if (activeTab === "users") await loadUsers({ force: true });
    else if (activeTab === "skies") await loadSkies({ force: true });
    else if (activeTab === "moderation") await loadModeration({ reported: reportedOnly, force: true });
    else if (activeTab === "activity") await loadActivity({ filter: activityFilter, force: true });
  };

  const handleAuthenticated = (
    authedUser: User,
    meta?: { displayName?: string; isNewUser?: boolean }
  ) => {
    setError(null);
    setUser(authedUser);
    const verified = !needsEmailVerification(authedUser);
    setEmailVerified(verified);
    if (verified && meta?.displayName) {
      void upsertUserProfile(authedUser, {
        force: true,
        displayName: meta.displayName,
      }).catch(() => undefined);
    }
  };

  const handleEmailVerified = async (verifiedUser: User) => {
    setError(null);
    setUser(verifiedUser);
    setEmailVerified(true);
    authInitializedUidRef.current = verifiedUser.uid;
    setIsAdmin(null);
    const allowed = await checkIsAdmin(verifiedUser.uid);
    setIsAdmin(allowed);
    if (allowed) {
      void upsertUserProfile(verifiedUser, { force: true }).catch(() => undefined);
      void loadSummary(false);
    }
  };

  const handleSignOut = async () => {
    const services = getFirebaseServices();
    if (!services) return;
    clearAdminCache();
    await signOut(services.auth);
  };

  const handleRevealSingleWish = async (item: AdminModerationRecord) => {
    const key = `${item.skyId}::${item.id}`;
    setRevealingKey(key);
    setError(null);
    try {
      const message = await fetchWishMessageOnDemand(item.skyId, item.id);
      setModItems((prev) =>
        prev.map((row) =>
          row.skyId === item.skyId && row.id === item.id ? { ...row, message } : row
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not read wish message. Ensure updated firestore.rules are published."
      );
    } finally {
      setRevealingKey(null);
    }
  };

  const handleRevealLoadedPage = async () => {
    const hidden = modItems.filter((i) => i.message === undefined);
    if (hidden.length === 0) return;
    setRevealingPage(true);
    setError(null);
    try {
      const results = await Promise.allSettled(
        hidden.map(async (item) => ({
          skyId: item.skyId,
          id: item.id,
          message: await fetchWishMessageOnDemand(item.skyId, item.id),
        }))
      );
      const map = new Map<string, string>();
      for (const r of results) {
        if (r.status === "fulfilled") {
          map.set(`${r.value.skyId}::${r.value.id}`, r.value.message);
        }
      }
      setModItems((prev) =>
        prev.map((row) => {
          const m = map.get(`${row.skyId}::${row.id}`);
          return m !== undefined ? { ...row, message: m } : row;
        })
      );
    } finally {
      setRevealingPage(false);
    }
  };

  const handleDeleteWish = async (wish: AdminModerationRecord) => {
    if (
      !window.confirm(
        `Delete "${wish.senderNickname}"'s wish to "${wish.skyName}" permanently? This cannot be undone.`
      )
    ) {
      return;
    }

    const key = `${wish.skyId}::${wish.id}`;
    setDeletingKey(key);
    setError(null);
    try {
      await deleteWishAsAdmin(wish.skyId, wish.id);
      setModItems((prev) =>
        prev.filter((row) => !(row.skyId === wish.skyId && row.id === wish.id))
      );
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              totalWishes: Math.max(0, prev.totalWishes - 1),
              reportedCount: wish.reported
                ? Math.max(0, prev.reportedCount - 1)
                : prev.reportedCount,
            }
          : prev
      );
      setSkies((prev) =>
        prev.map((s) =>
          s.id === wish.skyId && s.wishCount !== null
            ? { ...s, wishCount: Math.max(0, s.wishCount - 1) }
            : s
        )
      );
      setActivityItems((prev) =>
        prev.filter((event) => event.id !== `wish_${wish.skyId}_${wish.id}`)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete wish. Publish the updated firestore.rules first."
      );
    } finally {
      setDeletingKey(null);
    }
  };

  const filteredModItems = useMemo(() => {
    const q = wishSearch.trim().toLowerCase();
    if (!q) return modItems;
    return modItems.filter(
      (w) =>
        w.senderNickname.toLowerCase().includes(q) ||
        w.recipientName.toLowerCase().includes(q) ||
        (w.recipientEmail?.toLowerCase().includes(q) ?? false) ||
        w.skyName.toLowerCase().includes(q) ||
        (w.shareCode?.toLowerCase().includes(q) ?? false) ||
        (w.message?.toLowerCase().includes(q) ?? false)
    );
  }, [modItems, wishSearch]);

  const unrevealedCount = useMemo(
    () => modItems.filter((i) => i.message === undefined).length,
    [modItems]
  );

  const isAnyLoading =
    loadingSummary ||
    loadingAnalytics ||
    loadingUsers ||
    loadingSkies ||
    loadingMod ||
    loadingActivity;

  const warnings = useMemo(() => {
    const list = [...(summary?.warnings ?? []), ...(analytics?.warnings ?? [])];
    return Array.from(new Set(list));
  }, [summary, analytics]);

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: "overview", label: "Overview", icon: Sparkles },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "moderation", label: "Moderation", icon: MessageSquareWarning, badge: summary?.reportedCount || undefined },
    { id: "users", label: "Users", icon: Users },
    { id: "skies", label: "Skies", icon: CloudMoon },
    { id: "activity", label: "Activity", icon: Activity },
  ];

  const isAuthScreen = configured && authReady && (!user || !emailVerified);
  const isCenteredCard = isAuthScreen || (configured && authReady && Boolean(user) && emailVerified && isAdmin === false);

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-clip">
      <SkyBackdrop festiveGlow={Boolean(isAdmin)} />

      {/* Header */}
      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pb-3 sm:px-6 lg:px-8">
        {isAuthScreen ? (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-[#c5cae6] transition hover:text-[#f4f2ff]"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        ) : (
          <Link href="/" className="group inline-flex min-w-0 items-center gap-2.5">
            <BrandLogo className="h-8 w-8 shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-9 sm:w-9" />
            <div className="min-w-0">
              <span className="block truncate font-display text-lg font-semibold text-[#f4f2ff] sm:text-xl">
                Midnight Wishes
              </span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#fde68a]/90">
                Owner Console
              </span>
            </div>
          </Link>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => void handleManualRefresh()}
              disabled={isAnyLoading}
              className="btn-ghost-glow inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold text-[#e0f2fe] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 text-[#38bdf8] ${isAnyLoading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          )}
          {user && emailVerified && (
            <button
              type="button"
              onClick={handleSignOut}
              className="btn-ghost-glow inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium text-[#e4e7f8]"
            >
              <LogOut className="h-4 w-4 text-[#c084fc]" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </header>

      <main
        className={`relative z-20 mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-6 sm:px-6 sm:pb-8 lg:px-8 ${
          isCenteredCard ? "justify-center pt-4" : "pt-4"
        }`}
      >
        {!configured ? (
          <div className="glass-panel mx-auto mt-12 w-full max-w-md rounded-3xl p-7 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-[#fde68a]" />
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#f8f6ff]">
              Firebase Not Configured
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#a6abcf]">
              Add your Firebase environment variables to access the owner-only admin
              dashboard.
            </p>
            <Link
              href="/"
              className="btn-ghost-glow mt-6 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-xs font-semibold"
            >
              Back Home
            </Link>
          </div>
        ) : !authReady ? (
          <div className="glass-panel mx-auto mt-12 w-full max-w-md rounded-3xl p-8 text-center text-sm text-[#a6abcf]">
            <Sparkles className="mx-auto mb-2 h-5 w-5 animate-pulse text-[#38bdf8]" />
            Verifying owner session…
          </div>
        ) : !user ? (
          <AuthCard
            variant="admin"
            onAuthenticated={handleAuthenticated}
          />
        ) : !emailVerified ? (
          <EmailVerificationCard
            user={user}
            onVerified={(verifiedUser) => void handleEmailVerified(verifiedUser)}
            onSignOut={handleSignOut}
          />
        ) : isAdmin === null ? (
          <div className="glass-panel mx-auto mt-12 w-full max-w-md rounded-3xl p-8 text-center text-sm text-[#a6abcf]">
            <ShieldCheck className="mx-auto mb-2 h-6 w-6 animate-pulse text-[#38bdf8]" />
            Checking admin authorization…
          </div>
        ) : !isAdmin ? (
          <div className="glass-panel animate-auth-enter relative mx-auto w-full max-w-[468px] overflow-hidden rounded-3xl border border-white/[0.12] bg-[#0b0920]/78 p-7 text-center shadow-[0_24px_70px_rgba(0,0,0,0.58)] backdrop-blur-xl sm:p-9">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fde68a]/40 to-transparent"
            />
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#fde68a]/25 bg-[#fde68a]/[0.08] text-[#fde68a]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-display text-[28px] font-semibold leading-tight text-[#f8f6ff] sm:text-[32px]">
              Access Denied
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#b8bee0]">
              You do not have permission to access this page.
            </p>
            <div className="mt-7 flex flex-col gap-3">
              <Link
                href="/"
                className="btn-electric inline-flex min-h-[50px] items-center justify-center rounded-xl px-5 text-base font-semibold"
              >
                Return to Home
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-ghost-glow inline-flex min-h-[46px] items-center justify-center rounded-xl px-5 text-sm font-semibold text-[#e6e9ff]"
              >
                Switch Account
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Title bar + Cache/Updated Status */}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#fde68a]/35 bg-[#fde68a]/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#fde68a]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Owner Console
                </div>
                <h1 className="mt-2.5 font-display text-3xl font-semibold text-[#f8f6ff] sm:text-4xl">
                  Admin <span className="electric-shimmer-text">Dashboard</span>
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#b4bae0]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38bdf8]/25 bg-[#090d2b]/75 px-3 py-1 text-[#ccebff]">
                  <Database className="h-3.5 w-3.5 text-[#38bdf8]" />
                  {lastFromCache ? "5m cache" : "Live sync"}
                </span>
                {lastUpdatedMs && (
                  <span>Updated {formatDateTimeIst(lastUpdatedMs)} IST</span>
                )}
              </div>
            </div>

            {warnings.length > 0 && (
              <div className="rounded-2xl border border-amber-300/35 bg-amber-500/12 p-4 text-sm text-amber-100">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <ul className="space-y-1">
                    {warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
                {error}
              </p>
            )}

            {/* 3 Hero KPI Cards (powered by getCountFromServer() — always low read cost!) */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Key metrics">
              <div className="glass-panel rounded-2xl border-[#38bdf8]/35 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#b6d5fa] sm:text-[13px]">
                    Total Registered Users
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#38bdf8]/35 bg-[#38bdf8]/15 text-[#7dd3fc]">
                    <Users className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 font-display text-4xl font-bold tabular-nums text-[#f8f6ff]">
                  {summary ? summary.totalUsers.toLocaleString() : "—"}
                </p>
                <p className="mt-1.5 text-[13px] text-[#8fd8fc]">
                  {summary ? `+${summary.usersToday} today (IST)` : "Loading…"}
                </p>
              </div>

              <div className="glass-panel rounded-2xl border-[#a855f7]/35 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e0c4fe] sm:text-[13px]">
                    Total Skies Created
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#a855f7]/35 bg-[#a855f7]/15 text-[#c084fc]">
                    <CloudMoon className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 font-display text-4xl font-bold tabular-nums text-[#f8f6ff]">
                  {summary ? summary.totalSkies.toLocaleString() : "—"}
                </p>
                <p className="mt-1.5 text-[13px] text-[#d4a5ff]">
                  {summary ? `+${summary.skiesToday} today (IST)` : "Loading…"}
                </p>
              </div>

              <div className="glass-panel rounded-2xl border-[#f5d076]/35 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#fde68a] sm:text-[13px]">
                    Total Wishes Sent
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#f5d076]/35 bg-[#f5d076]/15 text-[#fde68a]">
                    <Flame className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 font-display text-4xl font-bold tabular-nums text-[#f8f6ff]">
                  {summary ? summary.totalWishes.toLocaleString() : "—"}
                </p>
                <p className="mt-1.5 text-[13px] text-[#fde68a]">
                  {summary
                    ? `+${summary.wishesToday} today (IST)${summary.reportedCount > 0 ? ` · ${summary.reportedCount} reported` : ""}`
                    : "Loading…"}
                </p>
              </div>
            </section>

            {/* Lazy-Loaded Navigation Tabs */}
            <nav
              className="flex gap-2 overflow-x-auto pb-1"
              aria-label="Admin dashboard sections"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-95 ${
                      active
                        ? "border-[#38bdf8]/75 bg-gradient-to-r from-[#7c3aed]/35 to-[#0ea5e9]/30 text-[#f0f9ff] shadow-[0_0_18px_rgba(56,189,248,0.22)]"
                        : "border-[#a855f7]/22 bg-[#0a0724]/70 text-[#c4c9e8] hover:border-[#38bdf8]/45 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold leading-none text-[#141108]">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* TAB 1: Overview (ultra-light default — only KPI aggregations loaded!) */}
            {activeTab === "overview" && (
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    tab: "analytics" as const,
                    title: "Daily Analytics",
                    desc: "14-day IST registration, sky & wish trends via date-filtered aggregations.",
                    icon: BarChart3,
                    accent: "text-[#38bdf8]",
                  },
                  {
                    tab: "moderation" as const,
                    title: "Wish Moderation",
                    desc: "Paginated 25-item queue. Private wish messages load strictly on demand.",
                    icon: MessageSquareWarning,
                    accent: "text-[#fde68a]",
                  },
                  {
                    tab: "users" as const,
                    title: "Registered Users",
                    desc: "Browse latest sign-ups 25 at a time with cursor pagination.",
                    icon: Users,
                    accent: "text-[#c084fc]",
                  },
                  {
                    tab: "skies" as const,
                    title: "Skies & Creators",
                    desc: "See who created each sky, its 4-digit code, and wish count.",
                    icon: CloudMoon,
                    accent: "text-[#7dd3fc]",
                  },
                  {
                    tab: "activity" as const,
                    title: "Website Activity",
                    desc: "Chronological feed assembled lazily from paginated streams.",
                    icon: Activity,
                    accent: "text-[#e0f2fe]",
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.tab}
                      type="button"
                      onClick={() => handleSelectTab(card.tab)}
                      className="glass-panel glass-card-interactive flex flex-col items-start rounded-2xl p-6 text-left"
                    >
                      <div className="flex w-full items-center justify-between">
                        <Icon className={`h-5 w-5 ${card.accent}`} />
                        <ArrowRight className="h-4 w-4 text-[#a8b0d6]" />
                      </div>
                      <h2 className="mt-3.5 font-display text-[20px] font-semibold leading-snug text-[#f6f4ff]">
                        {card.title}
                      </h2>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-[#c2c7e6]">
                        {card.desc}
                      </p>
                    </button>
                  );
                })}
              </section>
            )}

            {/* TAB 2: Analytics (14-day date-filtered getCountFromServer()) */}
            {activeTab === "analytics" && (
              <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="glass-panel rounded-3xl p-5 sm:p-6 lg:col-span-7">
                  <div className="mb-4 flex items-center gap-2.5">
                    <UserPlus className="h-5 w-5 text-[#38bdf8]" />
                    <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                      Daily Registrations
                    </h2>
                  </div>
                  {analytics ? (
                    <DailyRegistrationsChart data={analytics.dailyMetrics} />
                  ) : (
                    <div className="flex h-48 items-center justify-center text-sm text-[#b4bae0]">
                      Running date-filtered aggregation queries…
                    </div>
                  )}
                </div>

                <div className="glass-panel rounded-3xl p-5 sm:p-6 lg:col-span-5">
                  <div className="mb-4 flex items-center gap-2.5">
                    <Activity className="h-5 w-5 text-[#fde68a]" />
                    <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                      Activity Trend
                    </h2>
                  </div>
                  {analytics ? (
                    <ActivityOverviewChart data={analytics.dailyMetrics} />
                  ) : (
                    <div className="flex h-48 items-center justify-center text-sm text-[#b4bae0]">
                      Running date-filtered aggregation queries…
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* TAB 3: Moderation (public metadata paginated, private wish text ON DEMAND) */}
            {activeTab === "moderation" && (
              <section className="glass-panel rounded-3xl border-[#f5d076]/28 p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <MessageSquareWarning className="h-5 w-5 text-[#fde68a]" />
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                        Wish Moderation Queue
                      </h2>
                      <p className="mt-0.5 text-[13px] text-[#b4bae0]">
                        Showing {modItems.length} loaded record{modItems.length === 1 ? "" : "s"} ({ADMIN_PAGE_SIZE} per page) · messages load only on demand
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <div className="relative flex-1 sm:w-60 sm:flex-none">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a4aad0]" />
                      <input
                        type="search"
                        value={wishSearch}
                        onChange={(e) => setWishSearch(e.target.value)}
                        placeholder="Filter loaded page…"
                        className="min-h-[40px] w-full rounded-full border border-[#a855f7]/25 bg-[#060417]/85 pl-9 pr-3 text-sm text-[#f4f2ff] placeholder-[#7f85ab] outline-none transition focus:border-[#38bdf8]/70"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleReported}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-[13px] font-semibold transition active:scale-95 ${
                        reportedOnly
                          ? "border-amber-300/70 bg-amber-500/22 text-amber-100"
                          : "border-white/15 bg-white/5 text-[#c8cde8] hover:border-amber-300/45"
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Reported ({summary?.reportedCount ?? 0})
                    </button>
                    {unrevealedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleRevealLoadedPage()}
                        disabled={revealingPage}
                        className="btn-ghost-glow inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[13px] font-semibold text-[#e0f2fe] disabled:opacity-50"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#7dd3fc]" />
                        {revealingPage ? "Loading…" : `Reveal Page (${unrevealedCount})`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Clear limitation notice whenever text search is used */}
                {wishSearch.trim() !== "" && (
                  <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#38bdf8]/30 bg-[#38bdf8]/10 px-4 py-2.5 text-[13px] text-[#ccebff]">
                    <Info className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" />
                    <span>
                      Text search filters only the <strong>{modItems.length}</strong> currently
                      loaded record{modItems.length === 1 ? "" : "s"} (and already-revealed
                      messages). Use <strong>Load More</strong> or the server-side{" "}
                      <strong>Reported</strong> filter for older records.
                    </span>
                  </div>
                )}

                {loadingMod && modItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#b4bae0]">
                    Loading moderation page…
                  </p>
                ) : filteredModItems.length === 0 ? (
                  <p className="rounded-2xl border border-white/8 bg-[#060417]/60 px-4 py-8 text-center text-sm text-[#b4bae0]">
                    {modItems.length === 0
                      ? reportedOnly
                        ? "No reported wishes found."
                        : "No wishes submitted yet."
                      : "No records on this loaded page match your search."}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredModItems.map((w) => {
                      const rowKey = `${w.skyId}::${w.id}`;
                      const dotColor = COLOR_MAP[w.color]?.primary ?? "#fde68a";
                      const isDeleting = deletingKey === rowKey;
                      const isRevealing = revealingKey === rowKey;

                      return (
                        <article
                          key={rowKey}
                          className={`rounded-2xl border bg-[#060417]/75 p-4 transition ${
                            w.reported
                              ? "border-amber-300/50 shadow-[0_0_20px_rgba(245,158,11,0.12)]"
                              : "border-[#a855f7]/20 hover:border-[#38bdf8]/40"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2.5">
                            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: dotColor, boxShadow: `0 0 8px ${dotColor}` }}
                              />
                              <span className="font-bold text-[#f4f2ff]">{w.senderNickname}</span>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#7dd3fc]" />
                              <span className="font-semibold text-[#bae6fd]">{w.recipientName}</span>
                              {w.recipientEmail && (
                                <span className="hidden text-[13px] text-[#adb4d6] sm:inline">
                                  ({w.recipientEmail})
                                </span>
                              )}
                              <span className="rounded-full border border-[#a855f7]/30 bg-[#a855f7]/14 px-2.5 py-0.5 text-xs font-medium text-[#e0c4fe]">
                                {w.skyName}
                                {w.shareCode ? ` · ${w.shareCode}` : ""}
                              </span>
                              {w.reported && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/55 bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-100">
                                  <Flag className="h-3 w-3" />
                                  Reported
                                </span>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-2.5">
                              <span className="text-xs whitespace-nowrap text-[#adb4d6]">
                                {formatDateTimeIst(w.createdAtMs)}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleDeleteWish(w)}
                                disabled={isDeleting}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/14 px-3 py-1 text-[13px] font-semibold text-rose-100 transition hover:bg-rose-500/26 active:scale-95 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {isDeleting ? "Removing…" : "Delete"}
                              </button>
                            </div>
                          </div>

                          {w.message !== undefined ? (
                            <p className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-[#0b0920]/80 px-4 py-3 text-[15px] leading-relaxed text-[#f4f5ff]">
                              {w.message}
                            </p>
                          ) : (
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#a855f7]/28 bg-[#0b0920]/55 px-4 py-2.5">
                              <span className="text-[13px] text-[#b4bae0]">
                                Message not loaded (saves Firestore reads until inspected)
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleRevealSingleWish(w)}
                                disabled={isRevealing}
                                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-3 py-1 text-[13px] font-semibold text-[#e0f2fe] hover:bg-[#38bdf8]/25 disabled:opacity-50"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                {isRevealing ? "Loading…" : "View Message"}
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}

                {modHasMore && (
                  <div className="mt-5 flex justify-center">
                    <button
                      type="button"
                      onClick={() => void loadModeration({ reported: reportedOnly, loadMore: true })}
                      disabled={loadingMod}
                      className="btn-ghost-glow inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold text-[#e0f2fe] disabled:opacity-50"
                    >
                      <ChevronDown className="h-4 w-4" />
                      {loadingMod ? "Loading…" : `Load Next ${ADMIN_PAGE_SIZE}`}
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* TAB 4: Registered Users (paginated 25/page) */}
            {activeTab === "users" && (
              <section className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-5 w-5 text-[#c084fc]" />
                    <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                      Registered Users
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#a855f7]/30 bg-[#120d36]/80 px-3 py-0.5 text-xs font-semibold tabular-nums text-[#d8b4fe]">
                    {users.length} loaded
                  </span>
                </div>

                {loadingUsers && users.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#b4bae0]">Loading users…</p>
                ) : users.length === 0 ? (
                  <p className="rounded-2xl border border-white/8 bg-[#060417]/60 px-4 py-8 text-center text-sm text-[#b4bae0]">
                    No registered user records yet. Users are recorded automatically the next
                    time they sign in.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#a855f7]/20 text-xs uppercase tracking-[0.14em] text-[#aeb4d8]">
                          <th className="pb-3 font-semibold">User</th>
                          <th className="pb-3 font-semibold">Skies</th>
                          <th className="pb-3 text-right font-semibold">Registered</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/6">
                        {users.map((u) => (
                          <tr key={u.uid} className="transition hover:bg-white/[0.03]">
                            <td className="py-3.5 pr-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#38bdf8]/35 bg-gradient-to-br from-[#7c3aed]/35 to-[#0ea5e9]/30 text-xs font-bold text-[#e0f2fe]">
                                  {getInitials(u.displayName, u.email)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-[#f4f2ff]">
                                    {u.displayName || "Unnamed User"}
                                  </p>
                                  <p className="truncate text-[13px] text-[#adb4d6]">
                                    {u.email || u.uid}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 pr-3">
                              <span className="inline-flex rounded-full border border-[#a855f7]/25 bg-[#a855f7]/12 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#e0c4fe]">
                                {u.skyCount ?? "—"}
                              </span>
                            </td>
                            <td className="py-3.5 text-right whitespace-nowrap text-[13px] text-[#c2c7e6]">
                              {formatDateTimeIst(u.createdAtMs)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {usersHasMore && (
                  <div className="mt-5 flex justify-center">
                    <button
                      type="button"
                      onClick={() => void loadUsers({ loadMore: true })}
                      disabled={loadingUsers}
                      className="btn-ghost-glow inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold text-[#e0f2fe] disabled:opacity-50"
                    >
                      <ChevronDown className="h-4 w-4" />
                      {loadingUsers ? "Loading…" : `Load Next ${ADMIN_PAGE_SIZE}`}
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* TAB 5: Skies & Creators (paginated 25/page) */}
            {activeTab === "skies" && (
              <section className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <CloudMoon className="h-5 w-5 text-[#fde68a]" />
                    <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                      Skies &amp; Creators
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#a855f7]/30 bg-[#120d36]/80 px-3 py-0.5 text-xs font-semibold tabular-nums text-[#d8b4fe]">
                    {skies.length} loaded
                  </span>
                </div>

                {loadingSkies && skies.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#b4bae0]">Loading skies…</p>
                ) : skies.length === 0 ? (
                  <p className="rounded-2xl border border-white/8 bg-[#060417]/60 px-4 py-8 text-center text-sm text-[#b4bae0]">
                    No skies created yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {skies.map((sky) => (
                      <div
                        key={sky.id}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-[#a855f7]/18 bg-[#060417]/70 px-4 py-3.5"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-[15px] font-semibold text-[#f4f2ff]">
                            {sky.name}
                          </p>
                          <p className="truncate text-[13px] text-[#c4e8ff]">
                            Created by {sky.ownerName}
                          </p>
                          <p className="truncate text-xs text-[#adb4d6]">
                            {[
                              sky.ownerEmail,
                              sky.shareCode ? `Code ${sky.shareCode}` : "Direct link",
                              formatRelativeTime(sky.createdAtMs),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#f5d076]/35 bg-[#f5d076]/14 px-3 py-0.5 text-xs font-bold tabular-nums text-[#fde68a]">
                          {sky.wishCount ?? "—"} {sky.wishCount === 1 ? "wish" : "wishes"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {skiesHasMore && (
                  <div className="mt-5 flex justify-center">
                    <button
                      type="button"
                      onClick={() => void loadSkies({ loadMore: true })}
                      disabled={loadingSkies}
                      className="btn-ghost-glow inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold text-[#e0f2fe] disabled:opacity-50"
                    >
                      <ChevronDown className="h-4 w-4" />
                      {loadingSkies ? "Loading…" : `Load Next ${ADMIN_PAGE_SIZE}`}
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* TAB 6: Website Activity (paginated streams, zero extra reads when cached) */}
            {activeTab === "activity" && (
              <section className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Activity className="h-5 w-5 text-[#38bdf8]" />
                    <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                      Website Activity
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "registration", label: "Registrations" },
                        { id: "sky", label: "Skies" },
                        { id: "wish", label: "Wishes" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleSelectActivityFilter(tab.id)}
                        className={`min-h-[36px] rounded-full border px-3.5 py-1 text-[13px] font-semibold transition active:scale-95 ${
                          activityFilter === tab.id
                            ? "border-[#38bdf8]/70 bg-[#38bdf8]/20 text-[#e0f2fe]"
                            : "border-white/15 bg-white/5 text-[#c2c7e6] hover:border-[#a855f7]/45"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loadingActivity && activityItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#b4bae0]">
                    Loading website activity…
                  </p>
                ) : activityItems.length === 0 ? (
                  <p className="rounded-2xl border border-white/8 bg-[#060417]/60 px-4 py-8 text-center text-sm text-[#b4bae0]">
                    No activity matching this filter yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-white/6">
                    {activityItems.map((event) => {
                      const iconStyle =
                        event.type === "registration"
                          ? "border-[#38bdf8]/35 bg-[#38bdf8]/15 text-[#7dd3fc]"
                          : event.type === "sky"
                            ? "border-[#a855f7]/35 bg-[#a855f7]/15 text-[#d8b4fe]"
                            : "border-[#f5d076]/35 bg-[#f5d076]/15 text-[#fde68a]";
                      const wishDotColor = event.color
                        ? COLOR_MAP[event.color]?.primary
                        : undefined;

                      return (
                        <li
                          key={event.id}
                          className="flex items-start justify-between gap-3 py-3.5"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <div
                              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${iconStyle}`}
                            >
                              {event.type === "registration" ? (
                                <UserPlus className="h-4 w-4" />
                              ) : event.type === "sky" ? (
                                <CloudMoon className="h-4 w-4" />
                              ) : (
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{
                                    backgroundColor: wishDotColor ?? "#fde68a",
                                    boxShadow: wishDotColor
                                      ? `0 0 8px ${wishDotColor}`
                                      : undefined,
                                  }}
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#f4f2ff]">
                                {event.title}
                              </p>
                              <p className="truncate text-[13px] text-[#adb4d6]">
                                {event.subtitle}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 whitespace-nowrap pt-0.5 text-xs text-[#adb4d6]">
                            {formatRelativeTime(event.timestampMs)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {activityHasMore && (
                  <div className="mt-5 flex justify-center">
                    <button
                      type="button"
                      onClick={() => void loadActivity({ filter: activityFilter, loadMore: true })}
                      disabled={loadingActivity}
                      className="btn-ghost-glow inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold text-[#e0f2fe] disabled:opacity-50"
                    >
                      <ChevronDown className="h-4 w-4" />
                      {loadingActivity ? "Loading…" : "Load Older Activity"}
                    </button>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      <CitySkyline isMidnight={Boolean(isAdmin)} className="mt-auto" />
    </div>
  );
}
