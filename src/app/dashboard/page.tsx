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

  const handleDeleteSky = async (skyId: string) => {
    if (!window.confirm("Delete this sky and its link? This cannot be undone.")) return;
    try {
      await deleteSkyRecord(skyId);
      setSkies((prev) => prev.filter((s) => s.id !== skyId));
    } catch {
      setError("Could not delete sky. Please try again.");
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
      <SkyBackdrop />

      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between px-5 pb-3">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <BrandLogo className="h-8 w-8" />
          <span className="font-display text-base font-semibold text-[#fff3d2]">
            Midnight Wishes
          </span>
        </Link>

        {user && (
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0c1638]/75 px-3 py-1.5 text-xs font-medium text-[#cbd6ec] hover:border-white/30 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        )}
      </header>

      <main className="relative z-20 mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-10 pt-6">
        <div className="text-center">
          <h1 className="font-display text-3xl font-semibold text-[#fff5d8] sm:text-4xl">
            Your New Year Sky
          </h1>
          <p className="mt-2 text-sm text-[#aebed9]">
            Create a private sky, set your midnight time zone, and share the link.
          </p>
        </div>

        {/* Firebase Not Configured Info (Stage 1 / Local Preview) */}
        {!configured ? (
          <div className="glass-panel mt-7 space-y-4 rounded-3xl p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f5d076]/35 bg-[#f5d076]/14 text-[#f5d076]">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#fff2c2]">
                Demo Mode Ready
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#b2c2df]">
                Firebase environment keys are not connected yet, so Google Sign-In and
                cloud Firestore are paused. Explore the full interactive Demo Sky right
                now — or add your keys to <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-[#ffe8a6]">.env.local</code>{" "}
                to go live!
              </p>
            </div>

            <div className="mx-auto flex w-full max-w-xs flex-col gap-2.5 pt-1">
              <Link
                href="/s/demo-aurora-2027"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e5b84b] via-[#fae092] to-[#dfa936] px-5 py-3 text-sm font-bold text-[#090f24] shadow-[0_10px_28px_rgba(245,208,118,0.28)]"
              >
                Open Live Demo Sky
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/privacy"
                className="text-xs text-[#8fa1c4] underline-offset-2 hover:text-[#f5d076] hover:underline"
              >
                Read Privacy Policy
              </Link>
            </div>
          </div>
        ) : !authReady ? (
          <div className="glass-panel mt-8 rounded-3xl p-8 text-center text-sm text-[#aebed9]">
            Checking sign-in status…
          </div>
        ) : !user ? (
          /* Google Sign-In Card */
          <div className="glass-panel mt-7 flex flex-col items-center rounded-3xl p-6 text-center sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f5d076]/30 bg-[#f5d076]/12 text-[#f5d076]">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-[#fff3d2]">
              Sign in to create your sky
            </h2>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#aec0dc]">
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
              className="mt-6 inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-2xl bg-[#f8f5ee] px-5 py-3.5 text-sm font-bold text-[#0c1229] shadow-lg transition hover:bg-white active:scale-[0.98]"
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
              className="mt-4 text-xs font-medium text-[#f5d076] hover:underline"
            >
              Or preview the Demo Sky first →
            </Link>
          </div>
        ) : (
          /* Signed-in Owner Console */
          <div className="mt-6 space-y-5">
            {/* Create Sky Form */}
            <form onSubmit={handleCreateSky} className="glass-panel rounded-3xl p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f5d076]/30 bg-[#f5d076]/12 text-[#f5d076]">
                  <Plus className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#fff3d2]">
                    Create a New Sky
                  </h2>
                  <p className="text-[11px] text-[#9eb0d1]">
                    Signed in as {user.displayName ?? user.email}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="sky-name"
                      className="text-xs font-semibold uppercase tracking-[0.12em] text-[#b7c6e4]"
                    >
                      Sky Name
                    </label>
                    <span className="text-[11px] text-[#8fa1c4]">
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
                    className="w-full rounded-xl border border-white/15 bg-[#060b1f]/80 px-3.5 py-2.5 text-sm text-[#f8f5ee] placeholder-[#6f80a3] outline-none focus:border-[#f5d076]/65 focus:ring-2 focus:ring-[#f5d076]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sky-tz"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#b7c6e4]"
                  >
                    <Globe className="h-3.5 w-3.5 text-[#f5d076]" />
                    Midnight Time Zone
                  </label>
                  <select
                    id="sky-tz"
                    value={timeZone}
                    onChange={(e) => setTimeZone(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#060b1f] px-3.5 py-2.5 text-sm text-[#f8f5ee] outline-none focus:border-[#f5d076]/65 focus:ring-2 focus:ring-[#f5d076]/20"
                  >
                    {timeZoneOptions.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[11px] text-[#c7d4ec]">
                    Wishes unlock on{" "}
                    <strong className="text-[#f5d076]">{unlockPreview}</strong> (locked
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
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e5b84b] via-[#fae092] to-[#dfa936] px-5 py-3.5 text-sm font-bold text-[#090f24] shadow-[0_10px_28px_rgba(245,208,118,0.28)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {creating ? "Creating your sky…" : "Create My Sky Link"}
                </button>
              </div>
            </form>

            {/* Owner's existing skies */}
            <section className="space-y-3">
              <h2 className="px-1 font-display text-xl font-semibold text-[#fff3d2]">
                Your Skies
              </h2>

              {loadingSkies ? (
                <div className="glass-panel rounded-2xl p-6 text-center text-xs text-[#a5b5d4]">
                  Loading your skies…
                </div>
              ) : skies.length === 0 ? (
                <div className="glass-panel rounded-2xl p-6 text-center text-xs text-[#a5b5d4]">
                  You haven&apos;t created a sky yet. Use the form above to generate your
                  unique link!
                </div>
              ) : (
                skies.map((sky) => {
                  const shareUrl = `${origin}/s/${sky.id}`;
                  return (
                    <div key={sky.id} className="glass-panel space-y-3 rounded-2xl p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-lg font-semibold text-[#fff3d2]">
                            {sky.name}
                          </h3>
                          <p className="text-[11px] text-[#a6b7d6]">
                            Unlocks {formatUnlockDateLabel(sky.unlockAtMs, sky.timeZone)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            href={`/s/${sky.id}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#f5d076]/35 bg-[#f5d076]/14 px-3 py-1.5 text-xs font-semibold text-[#fff1c2] hover:bg-[#f5d076]/22"
                          >
                            Open
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSky(sky.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-400/20 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                            aria-label={`Delete ${sky.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <ShareBar skyName={sky.name} shareUrl={shareUrl} />
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}
      </main>

      <div className="pointer-events-none relative z-10 h-24 w-full sm:h-32">
        <CitySkyline className="h-full w-full" />
      </div>
    </div>
  );
}
