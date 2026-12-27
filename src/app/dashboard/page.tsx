"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  LogOut,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AuthCard, EmailVerificationCard } from "@/components/AuthCard";
import { BrandLogo } from "@/components/BrandLogo";
import { CitySkyline } from "@/components/CitySkyline";
import { ShareBar } from "@/components/ShareBar";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import { clearAdminCache, upsertUserProfile } from "@/lib/adminRepository";
import { needsEmailVerification } from "@/lib/auth";
import { MAX_SKY_NAME_LENGTH } from "@/lib/constants";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import {
  createSkyRecord,
  deleteSkyRecord,
  fetchOwnerSkies,
} from "@/lib/repository";
import {
  formatUnlockDateLabel,
  getMidnightUtcMs,
  getNextNewYear,
} from "@/lib/time";
import type { Sky } from "@/lib/types";
import { createSkySchema } from "@/lib/validation";

const DEFAULT_IST_TIMEZONE = "Asia/Kolkata";

export default function DashboardPage() {
  const router = useRouter();
  const configured = isFirebaseConfigured();

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!configured);
  const [emailVerified, setEmailVerified] = useState(false);
  const [skies, setSkies] = useState<Sky[]>([]);
  const [loadingSkies, setLoadingSkies] = useState(false);

  const [skyName, setSkyName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [clientNowMs, setClientNowMs] = useState<number | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setOrigin(window.location.origin);
      setClientNowMs(Date.now());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!configured) return;
    const services = getFirebaseServices();
    if (!services) return;
    const unsub = onAuthStateChanged(services.auth, (nextUser) => {
      setUser(nextUser);
      setEmailVerified(nextUser ? !needsEmailVerification(nextUser) : false);
      setAuthReady(true);
      if (!nextUser) {
        setSkies([]);
      } else if (!needsEmailVerification(nextUser)) {
        // Record/refresh user registration metadata (non-blocking)
        void upsertUserProfile(nextUser).catch(() => undefined);
        setLoadingSkies(true);
        fetchOwnerSkies(nextUser.uid)
          .then((list) => setSkies(list))
          .catch(() => setError("Could not load your skies. Check your Firestore rules."))
          .finally(() => setLoadingSkies(false));
      } else {
        setSkies([]);
      }
    });
    return unsub;
  }, [configured]);

  const unlockPreview = useMemo(() => {
    if (clientNowMs === null) return "January 1, 2027, at 12:00 AM IST (UTC+5:30)";
    const year = getNextNewYear(DEFAULT_IST_TIMEZONE, clientNowMs);
    const ms = getMidnightUtcMs(year, DEFAULT_IST_TIMEZONE);
    return formatUnlockDateLabel(ms, DEFAULT_IST_TIMEZONE);
  }, [clientNowMs]);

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

  const handleEmailVerified = (verifiedUser: User) => {
    setError(null);
    setUser(verifiedUser);
    setEmailVerified(true);
    void upsertUserProfile(verifiedUser, { force: true }).catch(() => undefined);
    setLoadingSkies(true);
    fetchOwnerSkies(verifiedUser.uid)
      .then((list) => setSkies(list))
      .catch(() => setError("Could not load your skies. Check your Firestore rules."))
      .finally(() => setLoadingSkies(false));
  };

  const handleSignOut = async () => {
    const services = getFirebaseServices();
    if (!services) return;
    await signOut(services.auth);
  };

  const handleCreateSky = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) return;
    const parsed = createSkySchema.safeParse({
      name: skyName,
      timeZone: DEFAULT_IST_TIMEZONE,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your sky details.");
      return;
    }

    setCreating(true);
    try {
      const created = await createSkyRecord({
        ownerUid: user.uid,
        name: parsed.data.name,
        timeZone: parsed.data.timeZone,
      });
      setSkies((prev) => [created, ...prev]);
      setSkyName("");
      router.push(`/s/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create your sky.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteSky = async (sky: Sky) => {
    if (!window.confirm("Delete this sky and its 4-digit code? This cannot be undone.")) return;
    setError(null);
    try {
      await deleteSkyRecord(sky.id);
      clearAdminCache();
      setSkies((prev) => prev.filter((s) => s.id !== sky.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete sky. Please try again.");
    }
  };

  const isAuthScreen = configured && authReady && (!user || !emailVerified);

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-clip">
      <SkyBackdrop />

      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-4xl items-center justify-between px-5 pb-3 sm:px-8">
        {isAuthScreen ? (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-[#c5cae6] transition hover:text-[#f4f2ff]"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        ) : (
          <Link href="/" className="group inline-flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8 transition-transform duration-300 group-hover:scale-105 sm:h-9 sm:w-9" />
            <span className="font-display text-lg font-semibold text-[#f4f2ff] sm:text-xl">
              Midnight Wishes
            </span>
          </Link>
        )}

        {user && emailVerified && (
          <button
            type="button"
            onClick={handleSignOut}
            className="btn-ghost-glow inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-[#e4e7f8]"
          >
            <LogOut className="h-4 w-4 text-[#7dd3fc]" />
            Sign out
          </button>
        )}
      </header>

      <main
        className={`relative z-20 mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 pb-6 sm:px-8 sm:pb-8 ${
          isAuthScreen ? "justify-center pt-4" : "pt-6 sm:pt-10"
        }`}
      >
        {!isAuthScreen && (
          <div className="animate-fade-up text-center">
            <h1 className="font-display text-3xl font-semibold text-[#f8f6ff] sm:text-4xl lg:text-5xl">
              Your <span className="electric-shimmer-text">New Year Sky</span>
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-[#bec3e3] sm:text-base">
              Create a private sky and share your 4-digit code with friends.
            </p>
          </div>
        )}

        {/* Firebase Not Configured Info (Demo Preview) */}
        {!configured ? (
          <div className="animate-fade-up glass-panel glass-card-interactive mx-auto mt-8 w-full max-w-lg space-y-5 rounded-3xl p-6 text-center sm:p-8">
            <div className="animate-glow-pulse mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#a855f7]/45 bg-gradient-to-br from-[#a855f7]/25 to-[#38bdf8]/20 text-[#bae6fd]">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#f4f2ff]">
                Demo Mode Ready
              </h2>
              <p className="mx-auto mt-2.5 max-w-md text-[15px] leading-relaxed text-[#bec3e3]">
                Firebase environment keys are not connected yet, so Google Sign-In and
                cloud Firestore are paused. Explore the full interactive Demo Sky right
                now — or add your keys to{" "}
                <code className="rounded border border-[#a855f7]/25 bg-[#191242] px-1.5 py-0.5 font-mono text-[13px] text-[#7dd3fc]">
                  .env.local
                </code>{" "}
                to go live!
              </p>
            </div>

            <div className="mx-auto flex w-full max-w-xs flex-col gap-3 pt-1">
              <Link
                href="/s/demo-aurora-2027"
                className="btn-electric inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-bold"
              >
                Open Live Demo Sky
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/privacy"
                className="text-sm text-[#b2b8dc] underline-offset-2 transition hover:text-[#7dd3fc] hover:underline"
              >
                Read Privacy Policy
              </Link>
            </div>
          </div>
        ) : !authReady ? (
          <div className="glass-panel mx-auto mt-8 w-full max-w-md rounded-3xl p-8 text-center text-[15px] text-[#c2c7e6]">
            <Sparkles className="mx-auto mb-2 h-5 w-5 animate-pulse text-[#38bdf8]" />
            Checking sign-in status…
          </div>
        ) : !user ? (
          <AuthCard
            onAuthenticated={handleAuthenticated}
            showDemoLink
          />
        ) : !emailVerified ? (
          <EmailVerificationCard
            user={user}
            onVerified={handleEmailVerified}
            onSignOut={handleSignOut}
          />
        ) : (
          /* Signed-in Owner Console: 1 col mobile, 2 cols desktop */
          <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Create Sky Form */}
            <form
              onSubmit={handleCreateSky}
              className="glass-panel rounded-3xl p-5 sm:p-6 lg:col-span-5"
            >
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#a855f7]/40 bg-gradient-to-br from-[#a855f7]/25 to-[#38bdf8]/20 text-[#bae6fd] shadow-[0_0_16px_rgba(168,85,247,0.25)]">
                  <Plus className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                    Create a New Sky
                  </h2>
                  <p className="truncate text-[13px] text-[#b4bae0]">
                    Signed in as {user.displayName ?? user.email}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="sky-name"
                      className="text-[15px] font-medium text-[#d4d9f2]"
                    >
                      Sky Name
                    </label>
                    <span className="text-[13px] tabular-nums text-[#a6accf]">
                      {skyName.length}/{MAX_SKY_NAME_LENGTH}
                    </span>
                  </div>
                  <input
                    id="sky-name"
                    type="text"
                    value={skyName}
                    onChange={(e) => setSkyName(e.target.value.slice(0, MAX_SKY_NAME_LENGTH))}
                    maxLength={MAX_SKY_NAME_LENGTH}
                    placeholder="e.g. Maya's Rooftop Sky"
                    required
                    className="min-h-[48px] w-full rounded-xl border border-[#a855f7]/28 bg-[#060417]/85 px-4 py-2.5 text-base text-[#f4f2ff] placeholder-[#7f85ab] outline-none transition focus:border-[#38bdf8]/75 focus:ring-2 focus:ring-[#38bdf8]/20"
                  />
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#c0c5e6]">
                    Wishes unlock automatically on{" "}
                    <strong className="text-[#7dd3fc]">{unlockPreview}</strong>.
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-100"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={creating}
                  className="btn-electric flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-[15px] font-bold disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {creating ? "Creating your sky…" : "Create My Sky Link"}
                </button>
              </div>
            </form>

            {/* Owner's existing skies */}
            <section className="space-y-3.5 lg:col-span-7">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-2xl font-semibold text-[#f4f2ff]">
                  Your Skies
                </h2>
                {skies.length > 0 && (
                  <span className="rounded-full border border-[#a855f7]/35 bg-[#161040]/75 px-3 py-0.5 text-xs font-semibold tabular-nums text-[#d8b4fe]">
                    {skies.length}
                  </span>
                )}
              </div>

              {loadingSkies ? (
                <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#c0c5e6]">
                  <Sparkles className="mx-auto mb-2 h-5 w-5 animate-pulse text-[#a855f7]" />
                  Loading your skies…
                </div>
              ) : skies.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-center text-[15px] leading-relaxed text-[#bec3e3]">
                  You haven&apos;t created a sky yet. Use the form to generate your
                  unique shareable link!
                </div>
              ) : (
                skies.map((sky) => {
                  const shareUrl = `${origin}/s/${sky.id}`;
                  return (
                    <div
                      key={sky.id}
                      className="glass-panel glass-card-interactive space-y-4 rounded-2xl p-5 sm:p-6"
                    >
                      <div className="relative z-10 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-xl font-semibold text-[#f4f2ff]">
                            {sky.name}
                          </h3>
                          <p className="mt-1 text-[13px] text-[#b4bae0]">
                            Unlocks {formatUnlockDateLabel(sky.unlockAtMs, sky.timeZone)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Link
                            href={`/s/${sky.id}`}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-3.5 py-1.5 text-sm font-semibold text-[#e0f2fe] transition hover:border-[#38bdf8]/75 hover:bg-[#38bdf8]/25 hover:shadow-[0_0_16px_rgba(56,189,248,0.28)]"
                          >
                            Open
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSky(sky)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/12 text-rose-200 transition hover:bg-rose-500/22 active:scale-95"
                            aria-label={`Delete ${sky.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <ShareBar skyName={sky.name} shareUrl={shareUrl} shareCode={sky.shareCode} />
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}
      </main>

      <CitySkyline className="mt-auto" />
    </div>
  );
}
