"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  ArrowRight,
  ExternalLink,
  Globe,
  Lock,
  LogOut,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CitySkyline } from "@/components/CitySkyline";
import { ShareBar } from "@/components/ShareBar";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import { MAX_SKY_NAME_LENGTH, POPULAR_TIMEZONES } from "@/lib/constants";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import {
  createSkyRecord,
  deleteSkyRecord,
  fetchOwnerSkies,
} from "@/lib/repository";
import {
  detectBrowserTimeZone,
  formatUnlockDateLabel,
  getMidnightUtcMs,
  getNextNewYear,
} from "@/lib/time";
import type { Sky } from "@/lib/types";
import { createSkySchema } from "@/lib/validation";

export default function DashboardPage() {
  const router = useRouter();
  const configured = isFirebaseConfigured();

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!configured);
  const [skies, setSkies] = useState<Sky[]>([]);
  const [loadingSkies, setLoadingSkies] = useState(false);

  const [skyName, setSkyName] = useState("");
  const [timeZone, setTimeZone] = useState("Asia/Kolkata");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [clientNowMs, setClientNowMs] = useState<number | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setTimeZone(detectBrowserTimeZone());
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
      setAuthReady(true);
      if (!nextUser) {
        setSkies([]);
      } else {
        setLoadingSkies(true);
        fetchOwnerSkies(nextUser.uid)
          .then((list) => setSkies(list))
          .catch(() => setError("Could not load your skies. Check your Firestore rules."))
          .finally(() => setLoadingSkies(false));
      }
    });
    return unsub;
  }, [configured]);

  const timeZoneOptions = useMemo(() => {
    const exists = POPULAR_TIMEZONES.some((tz) => tz.value === timeZone);
    if (exists) return POPULAR_TIMEZONES;
    return [{ value: timeZone, label: `${timeZone} (detected)` }, ...POPULAR_TIMEZONES];
  }, [timeZone]);

  const unlockPreview = useMemo(() => {
    if (clientNowMs === null) return "Jan 1 · 00:00";
    const year = getNextNewYear(timeZone, clientNowMs);
    const ms = getMidnightUtcMs(year, timeZone);
    return formatUnlockDateLabel(ms, timeZone);
  }, [timeZone, clientNowMs]);

  const handleGoogleSignIn = async () => {
    setError(null);
    const services = getFirebaseServices();
    if (!services) return;
    try {
      await signInWithPopup(services.auth, services.googleProvider);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google sign-in was cancelled or failed."
      );
    }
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
    const parsed = createSkySchema.safeParse({ name: skyName, timeZone });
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
    try {
      await deleteSkyRecord(sky.id, sky.shareCode);
      setSkies((prev) => prev.filter((s) => s.id !== sky.id));
    } catch {
      setError("Could not delete sky. Please try again.");
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
      <SkyBackdrop />

      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-4xl items-center justify-between px-5 pb-3 sm:px-8">
        <Link href="/" className="group inline-flex items-center gap-2.5">
          <BrandLogo className="h-8 w-8 transition-transform duration-300 group-hover:scale-105 sm:h-9 sm:w-9" />
          <span className="font-display text-base font-semibold text-[#f4f2ff] sm:text-lg">
            Midnight Wishes
          </span>
        </Link>

        {user && (
          <button
            type="button"
            onClick={handleSignOut}
            className="btn-ghost-glow inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#d4d8f3]"
          >
            <LogOut className="h-3.5 w-3.5 text-[#7dd3fc]" />
            Sign out
          </button>
        )}
      </header>

      <main className="relative z-20 mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 pb-12 pt-6 sm:px-8 sm:pt-10">
        <div className="animate-fade-up text-center">
          <h1 className="font-display text-3xl font-semibold text-[#f8f6ff] sm:text-4xl lg:text-5xl">
            Your <span className="electric-shimmer-text">New Year Sky</span>
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-sm text-[#a6abcf] sm:text-base">
            Create a private sky, set your midnight time zone, and share the link.
          </p>
        </div>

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
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#a8add1] sm:text-sm">
                Firebase environment keys are not connected yet, so Google Sign-In and
                cloud Firestore are paused. Explore the full interactive Demo Sky right
                now — or add your keys to{" "}
                <code className="rounded border border-[#a855f7]/25 bg-[#191242] px-1.5 py-0.5 font-mono text-[11px] text-[#7dd3fc]">
                  .env.local
                </code>{" "}
                to go live!
              </p>
            </div>

            <div className="mx-auto flex w-full max-w-xs flex-col gap-3 pt-1">
              <Link
                href="/s/demo-aurora-2027"
                className="btn-electric inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold"
              >
                Open Live Demo Sky
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/privacy"
                className="text-xs text-[#8f95bf] underline-offset-2 transition hover:text-[#7dd3fc] hover:underline"
              >
                Read Privacy Policy
              </Link>
            </div>
          </div>
        ) : !authReady ? (
          <div className="glass-panel mx-auto mt-8 w-full max-w-md rounded-3xl p-8 text-center text-sm text-[#a6abcf]">
            <Sparkles className="mx-auto mb-2 h-5 w-5 animate-pulse text-[#38bdf8]" />
            Checking sign-in status…
          </div>
        ) : !user ? (
          /* Google Sign-In Card */
          <div className="animate-fade-up glass-panel glass-card-interactive mx-auto mt-8 flex w-full max-w-md flex-col items-center rounded-3xl p-6 text-center sm:p-9">
            <div className="animate-glow-pulse flex h-14 w-14 items-center justify-center rounded-2xl border border-[#a855f7]/40 bg-gradient-to-br from-[#a855f7]/25 to-[#38bdf8]/20 text-[#bae6fd]">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-semibold text-[#f4f2ff]">
              Sign in to create your sky
            </h2>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#a8add1] sm:text-sm">
              Only you will be able to burst open wishes at midnight. Your friends do
              not need an account to send fireworks.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 w-full max-w-sm rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-200"
              >
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="mt-6 inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-2xl bg-[#f4f2ff] px-5 py-3.5 text-sm font-bold text-[#0b0820] shadow-[0_10px_28px_rgba(168,85,247,0.28)] transition hover:bg-white hover:shadow-[0_14px_34px_rgba(56,189,248,0.34)] active:scale-[0.98]"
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
              Continue with Google
            </button>

            <Link
              href="/s/demo-aurora-2027"
              className="mt-4 text-xs font-medium text-[#7dd3fc] transition hover:text-[#c084fc] hover:underline"
            >
              Or preview the Demo Sky first →
            </Link>
          </div>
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
                  <h2 className="font-display text-lg font-semibold text-[#f4f2ff]">
                    Create a New Sky
                  </h2>
                  <p className="truncate text-[11px] text-[#9ea3c9]">
                    Signed in as {user.displayName ?? user.email}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="sky-name"
                      className="text-xs font-semibold uppercase tracking-[0.12em] text-[#b8bce0]"
                    >
                      Sky Name
                    </label>
                    <span className="text-[11px] tabular-nums text-[#8a90b8]">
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
                    className="w-full rounded-xl border border-[#a855f7]/25 bg-[#060417]/85 px-3.5 py-2.5 text-sm text-[#f4f2ff] placeholder-[#6c729b] outline-none transition focus:border-[#38bdf8]/75 focus:ring-2 focus:ring-[#38bdf8]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sky-tz"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#b8bce0]"
                  >
                    <Globe className="h-3.5 w-3.5 text-[#38bdf8]" />
                    Midnight Time Zone
                  </label>
                  <select
                    id="sky-tz"
                    value={timeZone}
                    onChange={(e) => setTimeZone(e.target.value)}
                    className="w-full rounded-xl border border-[#a855f7]/25 bg-[#060417] px-3.5 py-2.5 text-sm text-[#f4f2ff] outline-none transition focus:border-[#38bdf8]/75 focus:ring-2 focus:ring-[#38bdf8]/20"
                  >
                    {timeZoneOptions.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-[11px] text-[#aeb3d6]">
                    Wishes unlock on{" "}
                    <strong className="text-[#7dd3fc]">{unlockPreview}</strong> (locked
                    permanently after creation).
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-200"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={creating}
                  className="btn-electric flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {creating ? "Creating your sky…" : "Create My Sky Link"}
                </button>
              </div>
            </form>

            {/* Owner's existing skies */}
            <section className="space-y-3.5 lg:col-span-7">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-xl font-semibold text-[#f4f2ff]">
                  Your Skies
                </h2>
                {skies.length > 0 && (
                  <span className="rounded-full border border-[#a855f7]/30 bg-[#161040]/70 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#c4b5fd]">
                    {skies.length}
                  </span>
                )}
              </div>

              {loadingSkies ? (
                <div className="glass-panel rounded-2xl p-8 text-center text-xs text-[#a6abcf]">
                  <Sparkles className="mx-auto mb-2 h-5 w-5 animate-pulse text-[#a855f7]" />
                  Loading your skies…
                </div>
              ) : skies.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-center text-xs leading-relaxed text-[#a6abcf] sm:text-sm">
                  You haven&apos;t created a sky yet. Use the form to generate your
                  unique shareable link!
                </div>
              ) : (
                skies.map((sky) => {
                  const shareUrl = `${origin}/s/${sky.id}`;
                  return (
                    <div
                      key={sky.id}
                      className="glass-panel glass-card-interactive space-y-3.5 rounded-2xl p-4 sm:p-5"
                    >
                      <div className="relative flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-lg font-semibold text-[#f4f2ff]">
                            {sky.name}
                          </h3>
                          <p className="mt-0.5 text-[11px] text-[#9ea3c9]">
                            Unlocks {formatUnlockDateLabel(sky.unlockAtMs, sky.timeZone)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            href={`/s/${sky.id}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-3 py-1.5 text-xs font-semibold text-[#e0f2fe] transition hover:border-[#38bdf8]/75 hover:bg-[#38bdf8]/25 hover:shadow-[0_0_16px_rgba(56,189,248,0.28)]"
                          >
                            Open
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSky(sky)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/12 text-rose-200 transition hover:bg-rose-500/22"
                            aria-label={`Delete ${sky.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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

      <div className="pointer-events-none relative z-10 h-24 w-full sm:h-32 lg:h-40">
        <CitySkyline className="h-full w-full" />
      </div>
    </div>
  );
}
