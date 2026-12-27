"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CloudMoon,
  Copy,
  Flag,
  Flame,
  Lock,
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
import { BrandLogo } from "@/components/BrandLogo";
import { CitySkyline } from "@/components/CitySkyline";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import {
  checkIsAdmin,
  deleteWishAsAdmin,
  fetchAdminDashboardData,
  upsertUserProfile,
} from "@/lib/adminRepository";
import { COLOR_MAP } from "@/lib/constants";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { formatRelativeTime } from "@/lib/time";
import type { ActivityType, AdminDashboardData, AdminWishRecord } from "@/lib/types";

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
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");
  const [wishSearch, setWishSearch] = useState("");
  const [reportedOnly, setReportedOnly] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoadingData(true);
    setError(null);
    try {
      const result = await fetchAdminDashboardData();
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load admin analytics."
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!configured) return;
    const services = getFirebaseServices();
    if (!services) return;

    const unsub = onAuthStateChanged(services.auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsAdmin(null);
        setData(null);
        return;
      }

      setIsAdmin(null);
      const allowed = await checkIsAdmin(nextUser.uid);
      setIsAdmin(allowed);
      if (allowed) {
        // Ensure the owner's own profile is recorded so skies they created resolve cleanly.
        await upsertUserProfile(nextUser).catch(() => undefined);
        void loadAnalytics();
      } else {
        setData(null);
      }
    });

    return unsub;
  }, [configured, loadAnalytics]);

  const handleGoogleSignIn = async () => {
    setError(null);
    const services = getFirebaseServices();
    if (!services) return;
    try {
      await signInWithPopup(services.auth, services.googleProvider);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in cancelled or failed.");
    }
  };

  const handleSignOut = async () => {
    const services = getFirebaseServices();
    if (!services) return;
    await signOut(services.auth);
  };

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted webviews.
    }
  };

  const handleDeleteWish = async (wish: AdminWishRecord) => {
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
      await loadAnalytics();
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

  const filteredActivity = useMemo(() => {
    if (!data) return [];
    if (activityFilter === "all") return data.recentActivity;
    return data.recentActivity.filter((item) => item.type === activityFilter);
  }, [data, activityFilter]);

  const filteredWishes = useMemo(() => {
    if (!data) return [];
    const q = wishSearch.trim().toLowerCase();
    return data.wishes.filter((w) => {
      if (reportedOnly && !w.reported) return false;
      if (!q) return true;
      return (
        w.senderNickname.toLowerCase().includes(q) ||
        w.recipientName.toLowerCase().includes(q) ||
        (w.recipientEmail?.toLowerCase().includes(q) ?? false) ||
        w.skyName.toLowerCase().includes(q) ||
        (w.shareCode?.toLowerCase().includes(q) ?? false) ||
        w.message.toLowerCase().includes(q)
      );
    });
  }, [data, wishSearch, reportedOnly]);

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-clip">
      <SkyBackdrop festiveGlow={Boolean(isAdmin)} />

      {/* Header */}
      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pb-3 sm:px-6 lg:px-8">
        <Link href="/" className="group inline-flex min-w-0 items-center gap-2.5">
          <BrandLogo className="h-8 w-8 shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-9 sm:w-9" />
          <div className="min-w-0">
            <span className="block truncate font-display text-base font-semibold text-[#f4f2ff] sm:text-lg">
              Midnight Wishes
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fde68a]/85">
              Owner Console
            </span>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => void loadAnalytics()}
              disabled={loadingData}
              className="btn-ghost-glow inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#e0f2fe] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#38bdf8] ${loadingData ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="btn-ghost-glow inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#d4d8f3]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#c084fc]" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </header>

      <main className="relative z-20 mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-12 pt-4 sm:px-6 lg:px-8">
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
          <div className="glass-panel mx-auto mt-10 w-full max-w-md rounded-3xl border-[#a855f7]/35 p-6 text-center sm:p-9">
            <div className="animate-glow-pulse mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#fde68a]/40 bg-gradient-to-br from-[#a855f7]/25 to-[#38bdf8]/20 text-[#fde68a]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-semibold text-[#f8f6ff]">
              Owner Admin Access
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#a8add1] sm:text-sm">
              Sign in with your authorized owner Google account to view registrations,
              sky stats, moderation messages, and website activity.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-200"
              >
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-3 rounded-2xl bg-[#f4f2ff] px-5 py-3 text-sm font-bold text-[#0b0820] shadow-[0_10px_28px_rgba(168,85,247,0.28)] transition hover:bg-white active:scale-[0.98]"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Sign in with Google
            </button>
          </div>
        ) : isAdmin === null ? (
          <div className="glass-panel mx-auto mt-12 w-full max-w-md rounded-3xl p-8 text-center text-sm text-[#a6abcf]">
            <ShieldCheck className="mx-auto mb-2 h-6 w-6 animate-pulse text-[#38bdf8]" />
            Checking admin authorization…
          </div>
        ) : !isAdmin ? (
          <div className="glass-panel mx-auto mt-10 w-full max-w-md rounded-3xl border-rose-400/35 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/18 text-rose-300">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#f8f6ff]">
              Access Denied
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#b2b7d9]">
              This account (<strong className="text-[#f4f2ff]">{user.email}</strong>) is
              not authorized as a website owner admin. Access is strictly enforced by
              Firestore security rules.
            </p>

            <div className="mt-5 rounded-xl border border-white/10 bg-[#060417]/80 p-3 text-left">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9ea3c9]">
                Your Firebase UID (for setup in Firebase Console → /admins)
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#7dd3fc]">
                  {user.uid}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyUid()}
                  className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-2.5 py-1 text-[11px] font-semibold text-[#e0f2fe] hover:bg-[#38bdf8]/25"
                >
                  {copiedUid ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedUid ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-ghost-glow min-h-[42px] rounded-xl text-xs font-semibold"
              >
                Sign out &amp; switch account
              </button>
              <Link
                href="/"
                className="text-xs text-[#8f95bf] hover:text-[#7dd3fc] hover:underline"
              >
                Return to Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Title bar */}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#fde68a]/35 bg-[#fde68a]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fde68a]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Owner Console
                </div>
                <h1 className="mt-2 font-display text-3xl font-semibold text-[#f8f6ff] sm:text-4xl">
                  Admin <span className="electric-shimmer-text">Dashboard</span>
                </h1>
              </div>
              {data && (
                <p className="text-[11px] text-[#9ea3c9]">
                  Updated {formatDateTimeIst(data.fetchedAtMs)} IST · Owner-only moderation
                  access
                </p>
              )}
            </div>

            {/* Warnings if new rules/indexes are pending deployment */}
            {data && data.warnings.length > 0 && (
              <div className="rounded-2xl border border-amber-300/35 bg-amber-500/12 p-4 text-xs text-amber-100">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <ul className="space-y-1">
                    {data.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-xs text-rose-200"
              >
                {error}
              </p>
            )}

            {/* 3 Hero KPI Cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Key metrics">
              <div className="glass-panel rounded-2xl border-[#38bdf8]/35 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9ec5f5]">
                    Total Registered Users
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#38bdf8]/35 bg-[#38bdf8]/15 text-[#7dd3fc]">
                    <Users className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 font-display text-4xl font-bold tabular-nums text-[#f8f6ff]">
                  {data ? data.totalUsers : "—"}
                </p>
                <p className="mt-1.5 text-[11px] text-[#7dd3fc]">
                  {data ? `+${data.usersToday} today (IST)` : "Loading…"}
                </p>
              </div>

              <div className="glass-panel rounded-2xl border-[#a855f7]/35 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d8b4fe]">
                    Total Skies Created
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#a855f7]/35 bg-[#a855f7]/15 text-[#c084fc]">
                    <CloudMoon className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 font-display text-4xl font-bold tabular-nums text-[#f8f6ff]">
                  {data ? data.totalSkies : "—"}
                </p>
                <p className="mt-1.5 text-[11px] text-[#c084fc]">
                  {data ? `+${data.skiesToday} today (IST)` : "Loading…"}
                </p>
              </div>

              <div className="glass-panel rounded-2xl border-[#f5d076]/35 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#fde68a]">
                    Total Wishes Sent
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f5d076]/35 bg-[#f5d076]/15 text-[#fde68a]">
                    <Flame className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 font-display text-4xl font-bold tabular-nums text-[#f8f6ff]">
                  {data ? data.totalWishes : "—"}
                </p>
                <p className="mt-1.5 text-[11px] text-[#fde68a]">
                  {data
                    ? `+${data.wishesToday} today (IST)${data.reportedCount > 0 ? ` · ${data.reportedCount} reported` : ""}`
                    : "Loading…"}
                </p>
              </div>
            </section>

            {/* Wish Moderation Log (Who sent to whom + exact message + delete) */}
            <section className="glass-panel rounded-3xl border-[#f5d076]/28 p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <MessageSquareWarning className="h-5 w-5 text-[#fde68a]" />
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                      Wish Moderation Log
                    </h2>
                    <p className="text-[11px] text-[#9ea3c9]">
                      Inspect sender, recipient, sky creator, and message text for
                      abusive language checks
                    </p>
                  </div>
                </div>

                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <div className="relative flex-1 sm:w-60 sm:flex-none">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8f95bf]" />
                    <input
                      type="search"
                      value={wishSearch}
                      onChange={(e) => setWishSearch(e.target.value)}
                      placeholder="Search sender, sky, or text…"
                      className="min-h-[36px] w-full rounded-full border border-[#a855f7]/25 bg-[#060417]/85 pl-8 pr-3 text-xs text-[#f4f2ff] placeholder-[#6c729b] outline-none transition focus:border-[#38bdf8]/70"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportedOnly((v) => !v)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition active:scale-95 ${
                      reportedOnly
                        ? "border-amber-300/70 bg-amber-500/22 text-amber-100"
                        : "border-white/12 bg-white/5 text-[#b8bce0] hover:border-amber-300/45"
                    }`}
                  >
                    <Flag className="h-3 w-3" />
                    Reported ({data?.reportedCount ?? 0})
                  </button>
                </div>
              </div>

              {!data ? (
                <p className="py-8 text-center text-xs text-[#9ea3c9]">
                  Loading moderation log…
                </p>
              ) : filteredWishes.length === 0 ? (
                <p className="rounded-2xl border border-white/8 bg-[#060417]/60 px-4 py-8 text-center text-xs text-[#9ea3c9]">
                  {data.wishes.length === 0
                    ? "No wishes submitted yet."
                    : "No wishes match your search or filter."}
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredWishes.map((w) => {
                    const rowKey = `${w.skyId}::${w.id}`;
                    const dotColor = COLOR_MAP[w.color]?.primary ?? "#fde68a";
                    const isDeleting = deletingKey === rowKey;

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
                          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor: dotColor,
                                boxShadow: `0 0 8px ${dotColor}`,
                              }}
                            />
                            <span className="font-bold text-[#f4f2ff]">
                              {w.senderNickname}
                            </span>
                            <ArrowRight className="h-3 w-3 shrink-0 text-[#7dd3fc]" />
                            <span className="font-semibold text-[#bae6fd]">
                              {w.recipientName}
                            </span>
                            {w.recipientEmail && (
                              <span className="hidden text-[11px] text-[#8f95bf] sm:inline">
                                ({w.recipientEmail})
                              </span>
                            )}
                            <span className="rounded-full border border-[#a855f7]/30 bg-[#a855f7]/14 px-2 py-0.5 text-[10px] font-medium text-[#d8b4fe]">
                              {w.skyName}
                              {w.shareCode ? ` · ${w.shareCode}` : ""}
                            </span>
                            {w.reported && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/55 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-100">
                                <Flag className="h-2.5 w-2.5" />
                                Reported
                              </span>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-[10px] whitespace-nowrap text-[#8e94be] sm:text-[11px]">
                              {formatDateTimeIst(w.createdAtMs)}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleDeleteWish(w)}
                              disabled={isDeleting}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/14 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/26 active:scale-95 disabled:opacity-50"
                              aria-label={`Delete wish from ${w.senderNickname}`}
                            >
                              <Trash2 className="h-3 w-3" />
                              {isDeleting ? "Removing…" : "Delete"}
                            </button>
                          </div>
                        </div>

                        <p className="mt-2.5 whitespace-pre-wrap break-words rounded-xl border border-white/8 bg-[#0b0920]/80 px-3.5 py-2.5 text-sm leading-relaxed text-[#f1f3ff]">
                          {w.message}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Charts Row */}
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="glass-panel rounded-3xl p-5 sm:p-6 lg:col-span-7">
                <div className="mb-4 flex items-center gap-2.5">
                  <UserPlus className="h-5 w-5 text-[#38bdf8]" />
                  <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                    Daily Registrations
                  </h2>
                </div>
                {data ? (
                  <DailyRegistrationsChart data={data.dailyMetrics} />
                ) : (
                  <div className="flex h-48 items-center justify-center text-xs text-[#9ea3c9]">
                    Loading registration chart…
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
                {data ? (
                  <ActivityOverviewChart data={data.dailyMetrics} />
                ) : (
                  <div className="flex h-48 items-center justify-center text-xs text-[#9ea3c9]">
                    Loading activity trend…
                  </div>
                )}
              </div>
            </section>

            {/* Most Recent Registrations + Skies Created (with Creator) */}
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="glass-panel rounded-3xl p-5 sm:p-6 lg:col-span-7">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-5 w-5 text-[#c084fc]" />
                    <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                      Most Recent Registrations
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#a855f7]/30 bg-[#120d36]/80 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#c4b5fd]">
                    {data?.recentUsers.length ?? 0}
                  </span>
                </div>

                {!data ? (
                  <p className="py-8 text-center text-xs text-[#9ea3c9]">
                    Loading users…
                  </p>
                ) : data.recentUsers.length === 0 ? (
                  <p className="rounded-2xl border border-white/8 bg-[#060417]/60 px-4 py-8 text-center text-xs text-[#9ea3c9]">
                    No registered user records yet. Users are recorded automatically the
                    next time they sign in via Google.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[440px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#a855f7]/20 text-[10px] uppercase tracking-[0.16em] text-[#8e94be]">
                          <th className="pb-2.5 font-semibold">User</th>
                          <th className="pb-2.5 font-semibold">Skies</th>
                          <th className="pb-2.5 text-right font-semibold">Registered</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/6">
                        {data.recentUsers.map((u) => (
                          <tr key={u.uid} className="transition hover:bg-white/[0.03]">
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#38bdf8]/35 bg-gradient-to-br from-[#7c3aed]/35 to-[#0ea5e9]/30 text-[11px] font-bold text-[#e0f2fe]">
                                  {getInitials(u.displayName, u.email)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-[#f4f2ff]">
                                    {u.displayName || "Unnamed User"}
                                  </p>
                                  <p className="truncate text-[11px] text-[#8f95bf]">
                                    {u.email || u.uid}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="inline-flex rounded-full border border-[#a855f7]/25 bg-[#a855f7]/12 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#d8b4fe]">
                                {u.skyCount}
                              </span>
                            </td>
                            <td className="py-3 text-right whitespace-nowrap text-[11px] text-[#aeb3d6]">
                              {formatDateTimeIst(u.createdAtMs)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Skies Overview with Creator */}
              <div className="glass-panel rounded-3xl p-5 sm:p-6 lg:col-span-5">
                <div className="mb-4 flex items-center gap-2.5">
                  <Sparkles className="h-5 w-5 text-[#fde68a]" />
                  <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                    Skies &amp; Creators
                  </h2>
                </div>

                {!data ? (
                  <p className="py-8 text-center text-xs text-[#9ea3c9]">
                    Loading skies…
                  </p>
                ) : data.topSkies.length === 0 ? (
                  <p className="rounded-2xl border border-white/8 bg-[#060417]/60 px-4 py-8 text-center text-xs text-[#9ea3c9]">
                    No skies created yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.topSkies.map((sky) => (
                      <div
                        key={sky.id}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-[#a855f7]/18 bg-[#060417]/70 px-3.5 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#f4f2ff] sm:text-[13px]">
                            {sky.name}
                          </p>
                          <p className="truncate text-[11px] text-[#bae6fd]">
                            Created by {sky.ownerName}
                          </p>
                          <p className="truncate text-[10px] text-[#8f95bf]">
                            {[
                              sky.ownerEmail,
                              sky.shareCode ? `Code ${sky.shareCode}` : "Direct link",
                              formatRelativeTime(sky.createdAtMs),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#f5d076]/35 bg-[#f5d076]/14 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#fde68a]">
                          {sky.wishCount} {sky.wishCount === 1 ? "wish" : "wishes"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Website Activity Feed */}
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
                      onClick={() => setActivityFilter(tab.id)}
                      className={`min-h-[32px] rounded-full border px-3 py-1 text-[11px] font-semibold transition active:scale-95 ${
                        activityFilter === tab.id
                          ? "border-[#38bdf8]/70 bg-[#38bdf8]/20 text-[#e0f2fe]"
                          : "border-white/12 bg-white/5 text-[#aeb3d6] hover:border-[#a855f7]/45"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {!data ? (
                <p className="py-8 text-center text-xs text-[#9ea3c9]">
                  Loading website activity…
                </p>
              ) : filteredActivity.length === 0 ? (
                <p className="rounded-2xl border border-white/8 bg-[#060417]/60 px-4 py-8 text-center text-xs text-[#9ea3c9]">
                  No activity matching this filter yet.
                </p>
              ) : (
                <ul className="divide-y divide-white/6">
                  {filteredActivity.map((event) => {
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
                        className="flex items-start justify-between gap-3 py-3"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${iconStyle}`}
                          >
                            {event.type === "registration" ? (
                              <UserPlus className="h-3.5 w-3.5" />
                            ) : event.type === "sky" ? (
                              <CloudMoon className="h-3.5 w-3.5" />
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
                            <p className="truncate text-xs font-semibold text-[#f4f2ff] sm:text-[13px]">
                              {event.title}
                            </p>
                            <p className="truncate text-[11px] text-[#8f95bf]">
                              {event.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 whitespace-nowrap pt-0.5 text-[10px] text-[#8c92bc] sm:text-[11px]">
                          {formatRelativeTime(event.timestampMs)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>

      <div className="pointer-events-none relative z-10 h-20 w-full sm:h-28">
        <CitySkyline isMidnight={Boolean(isAdmin)} className="h-full w-full" />
      </div>
    </div>
  );
}
