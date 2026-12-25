"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Lock,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ROCKET_SLOTS, ROCKETS_PER_PAGE } from "@/lib/constants";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import {
  deleteRocketAndWish,
  fetchSkyAndRockets,
  isDemoSkyId,
  reportRocketWish,
  resetDemoState,
  revealWish,
  submitWish,
} from "@/lib/repository";
import { formatUnlockDateLabel } from "@/lib/time";
import type { CreateWishInput, Rocket, Sky, Wish } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { CitySkyline } from "./CitySkyline";
import { CountdownTimer } from "./CountdownTimer";
import { DemoToolbar } from "./DemoToolbar";
import {
  FireworkCanvas,
  type FireworkCanvasHandle,
  usePrefersReducedMotion,
} from "./FireworkCanvas";
import { DeleteConfirmModal, ReportModal } from "./Modals";
import { RocketGlyph } from "./RocketArtwork";
import { ShareBar } from "./ShareBar";
import { SkyBackdrop } from "./SkyBackdrop";
import { WishComposerModal } from "./WishComposerModal";
import { WishRevealModal } from "./WishRevealModal";

interface SkyExperienceProps {
  skyId: string;
}

export function SkyExperience({ skyId }: SkyExperienceProps) {
  const [sky, setSky] = useState<Sky | null>(null);
  const [rockets, setRockets] = useState<Rocket[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState(0);

  // Demo mode toggles (strictly active when sky.isDemo === true).
  const [demoRole, setDemoRole] = useState<"visitor" | "owner">("owner");
  const [demoMidnight, setDemoMidnight] = useState(false);

  // Interaction states
  const [composerOpen, setComposerOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [selectedRocket, setSelectedRocket] = useState<Rocket | null>(null);
  const [revealedWish, setRevealedWish] = useState<Wish | null>(null);
  const [revealLoading, setRevealLoading] = useState(false);
  const [revealError, setRevealError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Rocket | null>(null);
  const [reportTarget, setReportTarget] = useState<Rocket | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [clockUnlocked, setClockUnlocked] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [ownerMenuRocketId, setOwnerMenuRocketId] = useState<string | null>(null);

  const canvasRef = useRef<FireworkCanvasHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const isDemo = isDemoSkyId(skyId) || Boolean(sky?.isDemo);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setShareUrl(`${window.location.origin}/s/${skyId}`);
    }, 0);
    return () => window.clearTimeout(id);
  }, [skyId]);

  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    const services = getFirebaseServices();
    if (!services) return;
    return onAuthStateChanged(services.auth, setUser);
  }, []);

  useEffect(() => {
    let active = true;
    fetchSkyAndRockets(skyId)
      .then((result) => {
        if (!active) return;
        if (!result.sky) {
          setNotFound(true);
          setSky(null);
          setRockets([]);
        } else {
          setSky(result.sky);
          setRockets(result.rockets);
          setClockUnlocked(Date.now() >= result.sky.unlockAtMs);
        }
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [skyId]);

  const isOwner = isDemo
    ? demoRole === "owner"
    : Boolean(user && sky && user.uid === sky.ownerUid);

  const isUnlocked = isDemo ? demoMidnight : clockUnlocked;

  const totalPages = Math.max(1, Math.ceil(rockets.length / ROCKETS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);

  const visibleRockets = useMemo(() => {
    const start = safePage * ROCKETS_PER_PAGE;
    return rockets.slice(start, start + ROCKETS_PER_PAGE);
  }, [rockets, safePage]);

  const litCount = useMemo(() => rockets.filter((r) => r.lit).length, [rockets]);

  // Keyboard arrow navigation for pages
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (composerOpen || selectedRocket || deleteTarget || reportTarget) return;
      if (e.key === "ArrowLeft" && safePage > 0) setPage(safePage - 1);
      if (e.key === "ArrowRight" && safePage < totalPages - 1) setPage(safePage + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [safePage, totalPages, composerOpen, selectedRocket, deleteTarget, reportTarget]);

  const triggerBurstForSlot = useCallback((rocket: Rocket, slotIndex: number) => {
    const slot = ROCKET_SLOTS[slotIndex % ROCKET_SLOTS.length];
    canvasRef.current?.launchBurst({
      x: Math.min(0.86, Math.max(0.14, slot.x / 100)),
      y: Math.min(0.46, Math.max(0.16, slot.y / 100 + 0.08)),
      color: rocket.color,
      shape: rocket.shape,
      scale: 1.15,
    });
  }, []);

  const handleRocketTap = async (rocket: Rocket, slotIndex: number) => {
    if (!sky) return;
    setOwnerMenuRocketId(null);

    if (!isUnlocked) {
      if (isOwner) {
        setOwnerMenuRocketId((prev) => (prev === rocket.id ? null : rocket.id));
      }
      showToast(
        `${rocket.nickname}'s wish is sealed until ${formatUnlockDateLabel(sky.unlockAtMs, sky.timeZone)}.`
      );
      return;
    }

    if (!isOwner) {
      // Visitors can enjoy a celebratory burst visual, while the message remains owner-only.
      triggerBurstForSlot(rocket, slotIndex);
      showToast(`Only the sky owner can unseal and read ${rocket.nickname}'s wish.`);
      return;
    }

    // Launch rocket animation & burst before opening the revealed wish card.
    const launchDelay = reducedMotion || rocket.lit ? 0 : 480;
    if (!rocket.lit && !reducedMotion) {
      setLaunchingId(rocket.id);
    }

    window.setTimeout(async () => {
      setLaunchingId(null);
      triggerBurstForSlot(rocket, slotIndex);
      setSelectedRocket(rocket);
      setRevealedWish(null);
      setRevealError(null);
      setRevealLoading(true);

      try {
        const wish = await revealWish(sky, rocket.id, { demoUnlocked: demoMidnight });
        setRevealedWish(wish);
        setRockets((prev) =>
          prev.map((r) => (r.id === rocket.id ? { ...r, lit: true, litAtMs: Date.now() } : r))
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg === "SEALED_BEFORE_MIDNIGHT" || msg.toLowerCase().includes("permission")) {
          setRevealError(
            "This wish is still sealed by the server until midnight in the owner's time zone."
          );
        } else {
          setRevealError(msg || "Unable to open this wish right now.");
        }
      } finally {
        setRevealLoading(false);
      }
    }, launchDelay);
  };

  const handleBurstNext = () => {
    const nextIdx = rockets.findIndex((r) => !r.lit);
    if (nextIdx === -1) {
      // Re-burst a random rocket from the current page for joy!
      if (visibleRockets.length > 0) {
        const idx = Math.floor(Math.random() * visibleRockets.length);
        triggerBurstForSlot(visibleRockets[idx], idx);
        showToast("Every wish is glowing! Tap any firework to re-read.");
      }
      return;
    }
    const targetPage = Math.floor(nextIdx / ROCKETS_PER_PAGE);
    const slotOnPage = nextIdx % ROCKETS_PER_PAGE;
    const target = rockets[nextIdx];
    setPage(targetPage);
    window.setTimeout(() => {
      void handleRocketTap(target, slotOnPage);
    }, targetPage !== safePage ? 160 : 20);
  };

  const handleSubmitWish = async (input: CreateWishInput) => {
    if (!sky) return;
    const { rocket } = await submitWish(sky, input);
    setRockets((prev) => [rocket, ...prev]);
    setPage(0);
    // Celebratory launch burst in the chosen color & shape!
    canvasRef.current?.launchBurst({
      x: 0.5,
      y: 0.28,
      color: rocket.color,
      shape: rocket.shape,
      scale: 1.05,
    });
    showToast(`Your rocket is sealed in ${sky.name} until midnight!`);
  };

  const handleDeleteRocket = async (rocket: Rocket) => {
    if (!sky) return;
    await deleteRocketAndWish(sky, rocket.id);
    setRockets((prev) => prev.filter((r) => r.id !== rocket.id));
    if (selectedRocket?.id === rocket.id) {
      setSelectedRocket(null);
      setRevealedWish(null);
    }
    setOwnerMenuRocketId(null);
    showToast(`Removed ${rocket.nickname}'s firework.`);
  };

  const handleReportRocket = async (rocket: Rocket, reason: string) => {
    if (!sky) return;
    const ownerUid = isDemo ? sky.ownerUid : user?.uid ?? sky.ownerUid;
    await reportRocketWish({ sky, rocketId: rocket.id, ownerUid, reason });
    setRockets((prev) =>
      prev.map((r) => (r.id === rocket.id ? { ...r, reported: true } : r))
    );
    if (selectedRocket?.id === rocket.id) {
      setSelectedRocket({ ...rocket, reported: true });
    }
    showToast("Report submitted for review. You can also delete this firework.");
  };

  const handleResetDemo = () => {
    const fresh = resetDemoState();
    setSky(fresh.sky);
    setRockets(fresh.rockets);
    setPage(0);
    setSelectedRocket(null);
    setRevealedWish(null);
    showToast("Demo sky refreshed with 15 rockets.");
  };

  if (loading) {
    return (
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <SkyBackdrop />
        <div className="relative z-10 flex flex-col items-center gap-3">
          <Sparkles className="h-7 w-7 animate-pulse text-[#f5d076]" />
          <p className="font-display text-lg text-[#f8e7b2]">Lighting up the sky…</p>
        </div>
      </div>
    );
  }

  if (notFound || !sky) {
    return (
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <SkyBackdrop />
        <div className="glass-panel relative z-10 max-w-sm rounded-3xl p-6">
          <BrandLogo className="mx-auto h-11 w-11" />
          <h1 className="mt-3 font-display text-2xl font-semibold text-[#fff3d2]">
            Sky Not Found
          </h1>
          <p className="mt-2 text-sm text-[#aebed9]">
            This link may be mistyped or the sky was removed by its owner.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Link
              href="/s/demo-aurora-2027"
              className="rounded-xl bg-[#f5d076] px-4 py-2.5 text-sm font-bold text-[#090f24] hover:bg-[#ffe08a]"
            >
              Explore Demo Sky
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-[#dce4f5] hover:bg-white/10"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
      <SkyBackdrop festiveGlow={isUnlocked} />

      {/* Full-screen firework burst canvas */}
      <div className="pointer-events-none fixed inset-0 z-20">
        <FireworkCanvas ref={canvasRef} />
      </div>

      {/* Top Navigation Bar */}
      <header className="safe-pt relative z-30 mx-auto flex w-full max-w-lg items-center justify-between gap-2 px-4 pb-2">
        <Link
          href="/"
          className="inline-flex min-w-0 items-center gap-2 rounded-full border border-white/10 bg-[#080f27]/65 py-1 pl-1 pr-3 backdrop-blur-md transition hover:border-[#f5d076]/40"
        >
          <BrandLogo className="h-7 w-7 shrink-0" />
          <span className="truncate font-display text-sm font-semibold text-[#fff3d2]">
            Midnight Wishes
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          {isOwner && (
            <button
              type="button"
              onClick={() => setShareOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#f5d076]/35 bg-[#0b1433]/80 px-3 text-xs font-semibold text-[#f8e7b2] backdrop-blur-md transition hover:border-[#f5d076]/65 active:scale-95"
              aria-expanded={shareOpen}
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share</span>
            </button>
          )}
          <CountdownTimer
            unlockAtMs={sky.unlockAtMs}
            timeZone={sky.timeZone}
            forceUnlocked={isUnlocked}
            compact
            onUnlock={() => setClockUnlocked(true)}
          />
        </div>
      </header>

      {/* Main phone-first stage */}
      <main className="relative z-20 mx-auto flex w-full max-w-lg flex-1 flex-col px-4">
        {/* Demo mode controls */}
        {isDemo && (
          <div className="mt-1">
            <DemoToolbar
              demoRole={demoRole}
              demoMidnight={demoMidnight}
              onToggleRole={setDemoRole}
              onToggleMidnight={setDemoMidnight}
              onReset={handleResetDemo}
            />
          </div>
        )}

        {/* Collapsible owner share drawer */}
        {isOwner && shareOpen && (
          <div className="animate-sheet-up glass-panel mt-2.5 rounded-2xl p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-[#fff2c2]">
                Invite friends to add fireworks
              </p>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="rounded-full p-1 text-[#9eb0d1] hover:text-white"
                aria-label="Close share panel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <ShareBar skyName={sky.name} shareUrl={shareUrl} />
          </div>
        )}

        {/* Sky Title & Status */}
        <section className="mt-3 text-center">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#fff5d8] drop-shadow-[0_2px_18px_rgba(245,208,118,0.22)] sm:text-3xl">
            {sky.name}
          </h1>
          <div className="mt-1.5 flex items-center justify-center gap-2 text-xs text-[#b5c4e2]">
            <span>
              {rockets.length} {rockets.length === 1 ? "rocket" : "rockets"} in the sky
            </span>
            {isUnlocked && isOwner && rockets.length > 0 && (
              <>
                <span className="text-[#f5d076]/45">·</span>
                <span className="font-semibold text-[#f5d076]">
                  {litCount}/{rockets.length} burst
                </span>
              </>
            )}
          </div>

          {/* Full Countdown before midnight */}
          {!isUnlocked && (
            <div className="mt-3">
              <CountdownTimer
                unlockAtMs={sky.unlockAtMs}
                timeZone={sky.timeZone}
                forceUnlocked={isUnlocked}
              />
            </div>
          )}
        </section>

        {/* Rocket Sky Stage (up to 12 rockets per screen) */}
        <section
          className="relative mt-2 min-h-[330px] flex-1 sm:min-h-[360px]"
          aria-label="New Year firework sky"
        >
          {rockets.length === 0 ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-6 text-center">
              <div className="rounded-full border border-[#f5d076]/25 bg-[#0c1638]/70 p-4">
                <Sparkles className="h-7 w-7 text-[#f5d076]" />
              </div>
              <p className="mt-3 font-display text-lg text-[#fff1c2]">
                The sky is waiting for its first spark
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#a5b5d4]">
                {isOwner
                  ? "Share your private link so friends can send up sealed New Year wishes."
                  : "Be the first to launch a firework wish into this sky!"}
              </p>
            </div>
          ) : (
            <>
              {visibleRockets.map((rocket, idx) => {
                const slot = ROCKET_SLOTS[idx % ROCKET_SLOTS.length];
                const isLaunching = launchingId === rocket.id;
                const menuOpen = ownerMenuRocketId === rocket.id && isOwner && !isUnlocked;

                return (
                  <div
                    key={rocket.id}
                    className={`absolute flex flex-col items-center ${
                      isLaunching ? "animate-rocket-launch z-30" : "animate-rocket-sway z-10"
                    }`}
                    style={
                      {
                        left: `${slot.x}%`,
                        top: `${slot.y}%`,
                        "--rocket-tilt": `${slot.tilt}deg`,
                        "--sway-delay": `${slot.delay}s`,
                        "--sway-dur": `${4.8 + (slot.delay % 1.4)}s`,
                        transform: "translate(-50%, 0)",
                      } as React.CSSProperties
                    }
                  >
                    <button
                      type="button"
                      onClick={() => void handleRocketTap(rocket, idx)}
                      className="group relative flex flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d076] rounded-xl"
                      aria-label={
                        isUnlocked
                          ? isOwner
                            ? `${rocket.lit ? "Re-read" : "Burst"} ${rocket.nickname}'s firework wish`
                            : `${rocket.nickname}'s firework`
                          : `${rocket.nickname}'s sealed wish rocket`
                      }
                    >
                      <div
                        className="transition-transform duration-200 group-hover:scale-110 group-active:scale-95"
                        style={{ transform: `scale(${slot.scale})` }}
                      >
                        <RocketGlyph
                          color={rocket.color}
                          shape={rocket.shape}
                          lit={isUnlocked && rocket.lit}
                          readyToBurst={isUnlocked && !rocket.lit}
                          className="h-14 w-10 sm:h-16 sm:w-12"
                        />
                      </div>

                      {/* Lock pill before midnight, subtle dot after */}
                      <span
                        className={`mt-0.5 inline-flex max-w-[82px] items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm transition ${
                          isUnlocked && !rocket.lit
                            ? "border-[#f5d076]/55 bg-[#192552]/90 text-[#fff1c2]"
                            : isUnlocked && rocket.lit
                              ? "border-white/15 bg-[#090f24]/75 text-[#c8d5ee]"
                              : "border-white/12 bg-[#070d22]/80 text-[#d8e1f2]"
                        }`}
                      >
                        {!isUnlocked && (
                          <Lock className="h-2.5 w-2.5 shrink-0 text-[#f5d076]/85" aria-hidden="true" />
                        )}
                        <span className="truncate">{rocket.nickname}</span>
                      </span>
                    </button>

                    {/* Owner quick-moderation popover for unlit sealed rockets */}
                    {menuOpen && (
                      <div className="glass-panel mt-1.5 flex items-center gap-1 rounded-full px-2 py-1 shadow-xl">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReportTarget(rocket);
                            setOwnerMenuRocketId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-400/15"
                          aria-label={`Report ${rocket.nickname}'s rocket`}
                        >
                          <Flag className="h-2.5 w-2.5" />
                          Report
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(rocket);
                            setOwnerMenuRocketId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-rose-200 hover:bg-rose-400/15"
                          aria-label={`Delete ${rocket.nickname}'s rocket`}
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Pagination Arrows (shown when > 12 rockets) */}
              {totalPages > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={safePage === 0}
                    className="absolute left-0 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#f5d076]/30 bg-[#080f27]/80 text-[#f8e7b2] backdrop-blur-md transition hover:border-[#f5d076]/65 hover:bg-[#13204c] disabled:opacity-25"
                    aria-label="Previous rockets page"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={safePage >= totalPages - 1}
                    className="absolute right-0 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#f5d076]/30 bg-[#080f27]/80 text-[#f8e7b2] backdrop-blur-md transition hover:border-[#f5d076]/65 hover:bg-[#13204c] disabled:opacity-25"
                    aria-label="Next rockets page"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </>
          )}
        </section>

        {/* Page indicator when paginated */}
        {totalPages > 1 && (
          <div className="relative z-20 mb-2 flex items-center justify-center gap-2">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPage(i)}
                className={`h-2 rounded-full transition-all ${
                  i === safePage
                    ? "w-6 bg-[#f5d076]"
                    : "w-2 bg-white/25 hover:bg-white/45"
                }`}
                aria-label={`Go to sky page ${i + 1}`}
              />
            ))}
            <span className="ml-1 text-[11px] font-medium tabular-nums text-[#b5c4e2]">
              {safePage + 1} / {totalPages}
            </span>
          </div>
        )}
      </main>

      {/* City Skyline anchored above safe bottom action bar */}
      <div className="pointer-events-none relative z-10 -mt-10 h-28 w-full sm:h-36">
        <CitySkyline isMidnight={isUnlocked} className="h-full w-full" />
      </div>

      {/* Bottom Action Dock */}
      <footer className="safe-pb relative z-30 bg-[#050814] px-4 pt-2">
        <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-2">
          {isUnlocked && isOwner ? (
            <div className="flex w-full items-center gap-2">
              <button
                type="button"
                onClick={handleBurstNext}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e5b84b] via-[#f9df8e] to-[#deab38] px-4 py-3.5 text-sm font-bold text-[#090f24] shadow-[0_8px_28px_rgba(245,208,118,0.28)] transition hover:brightness-105 active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4" />
                {litCount < rockets.length
                  ? `Burst Next Wish (${rockets.length - litCount} left)`
                  : "Replay a Firework"}
              </button>
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#f5d076]/30 bg-[#101a3f] text-[#f8e7b2] transition hover:bg-[#19285c]"
                aria-label="Add your own wish"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <div className="flex w-full items-center gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e5b84b] via-[#f9df8e] to-[#deab38] px-4 py-3.5 text-sm font-bold text-[#090f24] shadow-[0_8px_28px_rgba(245,208,118,0.28)] transition hover:brightness-105 active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4" />
                Send a Firework Wish
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => setShareOpen((v) => !v)}
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#f5d076]/30 bg-[#101a3f] px-4 text-xs font-semibold text-[#f8e7b2] transition hover:bg-[#19285c]"
                >
                  <Share2 className="h-4 w-4" />
                  Invite
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 text-[11px] text-[#7c8eb0]">
            <Link href="/dashboard" className="hover:text-[#f5d076]">
              Create your own sky
            </Link>
            <span>·</span>
            <Link href="/privacy" className="hover:text-[#f5d076]">
              Privacy
            </Link>
          </div>
        </div>
      </footer>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-sheet-up glass-panel fixed left-1/2 top-20 z-50 max-w-[90vw] -translate-x-1/2 rounded-full border-[#f5d076]/40 px-4 py-2 text-center text-xs font-medium text-[#fff2c2] shadow-2xl"
        >
          {toast}
        </div>
      )}

      {/* Modals */}
      <WishComposerModal
        open={composerOpen}
        sky={sky}
        onClose={() => setComposerOpen(false)}
        onSubmitWish={handleSubmitWish}
      />

      <WishRevealModal
        rocket={selectedRocket}
        wish={revealedWish}
        loading={revealLoading}
        error={revealError}
        isOwner={isOwner}
        onClose={() => {
          setSelectedRocket(null);
          setRevealedWish(null);
        }}
        onReplayBurst={(rocket) => {
          const idx = Math.max(
            0,
            visibleRockets.findIndex((r) => r.id === rocket.id)
          );
          triggerBurstForSlot(rocket, idx);
        }}
        onDelete={(rocket) => setDeleteTarget(rocket)}
        onReport={(rocket) => setReportTarget(rocket)}
      />

      <ReportModal
        rocket={reportTarget}
        onClose={() => setReportTarget(null)}
        onConfirm={handleReportRocket}
      />

      <DeleteConfirmModal
        rocket={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRocket}
      />
    </div>
  );
}
