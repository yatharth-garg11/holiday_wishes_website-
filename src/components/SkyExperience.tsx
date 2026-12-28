"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flag,
  Lock,
  MessageCircle,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  COLOR_MAP,
  ROCKET_SLOTS,
  ROCKET_SLOTS_MOBILE,
  ROCKET_SLOTS_TABLET,
  ROCKETS_PER_PAGE,
  ROCKETS_PER_PAGE_MOBILE,
  ROCKETS_PER_PAGE_TABLET,
  WISH_SYNC_INTERVAL_MS,
  WISHES_CLOSED_MESSAGE,
} from "@/lib/constants";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import {
  deleteRocketAndWish,
  DEMO_STORE_KEY,
  fetchNewRocketsSince,
  fetchSkyAndRockets,
  isDemoSkyId,
  reportRocketWish,
  resetDemoState,
  revealWish,
  submitWish,
} from "@/lib/repository";
import { getSkyEvolution } from "@/lib/skyEvolution";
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
import { MidnightExperienceOverlay } from "./MidnightExperienceOverlay";
import { DeleteConfirmModal, ReportModal } from "./Modals";
import { RocketGlyph } from "./RocketArtwork";
import { ShareBar } from "./ShareBar";
import { SkyBackdrop } from "./SkyBackdrop";
import { WishComposerModal } from "./WishComposerModal";
import { WishRevealModal } from "./WishRevealModal";

interface StoredVisitor {
  name: string;
  sentCount: number;
}

function sanitizeVisitorName(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
}

function getIstHour(): number {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    hour12: false,
  }).format(new Date());
  const num = Number(formatted);
  return Number.isFinite(num) ? num % 24 : 19;
}

function getTimeGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  return "Almost midnight";
}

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
  const [copiedCodeInline, setCopiedCodeInline] = useState(false);

  // Personalized visitor greeting state (zero Firestore reads: localStorage + optional ?to= param)
  const [visitorName, setVisitorName] = useState<string>("");
  const [visitorSentCount, setVisitorSentCount] = useState(0);
  const [istHour, setIstHour] = useState<number | null>(null);
  // Optional demo-only preview param (?previewWishes=0..15) to inspect every sky evolution stage
  const [previewWishes, setPreviewWishes] = useState<number | null>(null);
  // Responsive lantern density: 6 mobile (<640px), 8 tablet (640–1023px), 12 desktop (>=1024px)
  const [viewportTier, setViewportTier] = useState<"mobile" | "tablet" | "desktop">("desktop");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mqDesktop = window.matchMedia("(min-width: 1024px)");
    const mqTablet = window.matchMedia("(min-width: 640px)");
    const update = () => {
      if (mqDesktop.matches) setViewportTier("desktop");
      else if (mqTablet.matches) setViewportTier("tablet");
      else setViewportTier("mobile");
    };
    const id = window.setTimeout(update, 0);
    mqDesktop.addEventListener("change", update);
    mqTablet.addEventListener("change", update);
    return () => {
      window.clearTimeout(id);
      mqDesktop.removeEventListener("change", update);
      mqTablet.removeEventListener("change", update);
    };
  }, []);

  // Midnight Experience states (final 10s countdown -> synchronized firework finale)
  const [midnightPhase, setMidnightPhase] = useState<"idle" | "countdown" | "celebration">("idle");
  const [midnightSecondsLeft, setMidnightSecondsLeft] = useState(10);
  const [demoSimActive, setDemoSimActive] = useState(false);
  const midnightTriggeredRef = useRef(false);
  const finaleTimersRef = useRef<number[]>([]);

  const canvasRef = useRef<FireworkCanvasHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const syncCursorMsRef = useRef<number>(0);
  const syncInFlightRef = useRef(false);
  const syncTimerRef = useRef<number | null>(null);
  const finalSyncDoneRef = useRef(false);
  const prevUnlockedRef = useRef<boolean | null>(null);
  const [syncingRockets, setSyncingRockets] = useState(false);
  const [syncError, setSyncError] = useState(false);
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
      setIstHour(getIstHour());

      // Read optional ?to=<name> parameter or remembered visitor nickname from localStorage
      const params = new URLSearchParams(window.location.search);
      if (isDemoSkyId(skyId)) {
        const rawPreview = params.get("previewWishes");
        if (rawPreview !== null && /^\d+$/.test(rawPreview.trim())) {
          setPreviewWishes(Math.min(50, Math.max(0, Number(rawPreview.trim()))));
        }
      }
      const urlName = sanitizeVisitorName(params.get("to"));
      let stored: StoredVisitor | null = null;
      try {
        const raw = window.localStorage.getItem(`mw_visitor_${skyId}`);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<StoredVisitor>;
          const clean = sanitizeVisitorName(parsed.name);
          if (clean) {
            stored = {
              name: clean,
              sentCount: Math.max(0, Number(parsed.sentCount) || 0),
            };
          }
        }
      } catch {
        // Ignore unavailable or corrupted localStorage.
      }

      if (stored) {
        setVisitorName(urlName || stored.name);
        setVisitorSentCount(stored.sentCount);
      } else if (urlName) {
        setVisitorName(urlName);
      }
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
          const alreadyUnlocked = Date.now() >= result.sky.unlockAtMs;
          setSky(result.sky);
          setRockets(result.rockets);
          setClockUnlocked(alreadyUnlocked);
          syncCursorMsRef.current = result.rockets.reduce(
            (max, r) => (r.createdAtMs > max ? r.createdAtMs : max),
            0
          );
          finalSyncDoneRef.current = alreadyUnlocked;
          prevUnlockedRef.current = alreadyUnlocked;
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

  const clearFinaleTimers = useCallback(() => {
    for (const tid of finaleTimersRef.current) {
      window.clearTimeout(tid);
    }
    finaleTimersRef.current = [];
  }, []);

  /**
   * Choreographed 5-act synchronized firework display launched at midnight
   * (carefully paced to respect mobile GPU performance caps).
   */
  const launchGrandFinale = useCallback(() => {
    if (reducedMotion) return;
    clearFinaleTimers();

    const schedule = (delayMs: number, fn: () => void) => {
      const id = window.setTimeout(fn, delayMs);
      finaleTimersRef.current.push(id);
    };

    // Act 1 — Grand center gold bloom + flanking cyan/violet starbursts
    schedule(0, () => {
      canvasRef.current?.launchBurst({ x: 0.5, y: 0.24, color: "gold", shape: "chrysanthemum", scale: 1.32 });
    });
    schedule(180, () => {
      canvasRef.current?.launchBurst({ x: 0.2, y: 0.3, color: "cyan", shape: "starburst", scale: 1.05 });
      canvasRef.current?.launchBurst({ x: 0.8, y: 0.3, color: "violet", shape: "starburst", scale: 1.05 });
    });

    // Act 2 — Symmetrical cascading willow curtains
    schedule(1250, () => {
      canvasRef.current?.launchBurst({ x: 0.28, y: 0.22, color: "gold", shape: "willow", scale: 1.15 });
      canvasRef.current?.launchBurst({ x: 0.72, y: 0.22, color: "gold", shape: "willow", scale: 1.15 });
    });

    // Act 3 — Center heart + flanking silver rings
    schedule(2600, () => {
      canvasRef.current?.launchBurst({ x: 0.5, y: 0.28, color: "rose", shape: "heart", scale: 1.18 });
      canvasRef.current?.launchBurst({ x: 0.16, y: 0.24, color: "silver", shape: "ring", scale: 0.96 });
      canvasRef.current?.launchBurst({ x: 0.84, y: 0.24, color: "silver", shape: "ring", scale: 0.96 });
    });

    // Act 4 — Ascending left -> center -> right wave
    schedule(3900, () => {
      canvasRef.current?.launchBurst({ x: 0.22, y: 0.26, color: "violet", shape: "peony", scale: 1.05 });
    });
    schedule(4250, () => {
      canvasRef.current?.launchBurst({ x: 0.5, y: 0.19, color: "cyan", shape: "chrysanthemum", scale: 1.24 });
    });
    schedule(4600, () => {
      canvasRef.current?.launchBurst({ x: 0.78, y: 0.26, color: "gold", shape: "peony", scale: 1.05 });
    });

    // Act 5 — Closing champagne-gold crown salute
    schedule(5800, () => {
      canvasRef.current?.launchBurst({ x: 0.34, y: 0.2, color: "gold", shape: "willow", scale: 1.15 });
      canvasRef.current?.launchBurst({ x: 0.66, y: 0.2, color: "cyan", shape: "starburst", scale: 1.15 });
    });
    schedule(6900, () => {
      canvasRef.current?.launchBurst({ x: 0.5, y: 0.24, color: "gold", shape: "chrysanthemum", scale: 1.38 });
    });
  }, [clearFinaleTimers, reducedMotion]);

  useEffect(() => clearFinaleTimers, [clearFinaleTimers]);

  // Real-clock final 10-second watcher (triggers automatically on real skies!)
  useEffect(() => {
    if (!sky || isDemo) return;
    const tick = () => {
      const remainingMs = sky.unlockAtMs - Date.now();
      if (remainingMs > 0 && remainingMs <= 10_000) {
        const sec = Math.ceil(remainingMs / 1000);
        setMidnightSecondsLeft(sec);
        setMidnightPhase("countdown");
      } else if (remainingMs <= 0) {
        if (!midnightTriggeredRef.current && midnightPhase === "countdown") {
          midnightTriggeredRef.current = true;
          setClockUnlocked(true);
          setMidnightPhase("celebration");
          launchGrandFinale();
        } else {
          setClockUnlocked(true);
        }
      }
    };
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [sky, isDemo, midnightPhase, launchGrandFinale]);

  // Demo simulated 10-second countdown so users can preview The Midnight Experience anytime
  useEffect(() => {
    if (!demoSimActive) return;
    if (midnightSecondsLeft <= 0) {
      const doneTimer = window.setTimeout(() => {
        setDemoSimActive(false);
        setDemoMidnight(true);
        setMidnightPhase("celebration");
        launchGrandFinale();
      }, 0);
      return () => window.clearTimeout(doneTimer);
    }
    const tickTimer = window.setTimeout(() => {
      setMidnightSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(tickTimer);
  }, [demoSimActive, midnightSecondsLeft, launchGrandFinale]);

  const handleTestFinale = () => {
    clearFinaleTimers();
    setDemoMidnight(false);
    setMidnightSecondsLeft(10);
    setMidnightPhase("countdown");
    setDemoSimActive(true);
  };

  const handleDismissMidnight = () => {
    setDemoSimActive(false);
    clearFinaleTimers();
    if (midnightPhase === "countdown" && isDemo) {
      setDemoMidnight(true);
    }
    setMidnightPhase("idle");
  };

  const finaleIntensity =
    midnightPhase === "countdown"
      ? (11 - Math.max(1, Math.min(10, midnightSecondsLeft))) / 10
      : 0;

  const isOwner = isDemo
    ? demoRole === "owner"
    : Boolean(user && sky && user.uid === sky.ownerUid);

  const isUnlocked = isDemo ? demoMidnight : clockUnlocked;

  // Compute personalized greeting pill & sub-line cleanly from client state
  const greeting = useMemo(() => {
    if (istHour === null || !sky) return null;
    const timeWord = getTimeGreeting(istHour);
    const hasName = Boolean(visitorName);
    const displayName = visitorName || "friend";
    const isReturning = !isOwner && visitorSentCount > 0;

    if (isUnlocked) {
      return {
        tone: "midnight" as const,
        icon: "midnight" as const,
        pill: hasName && !isOwner
          ? `Happy New Year ${sky.year}, ${visitorName}!`
          : `Happy New Year ${sky.year}!`,
        sub: isOwner
          ? "It’s past midnight — tap any glowing lantern to open your wishes."
          : `It’s past midnight! Watch the lanterns glow inside ${sky.name}.`,
      };
    }

    if (isReturning) {
      return {
        tone: "returning" as const,
        icon: "returning" as const,
        pill: `Welcome back, ${displayName}!`,
        sub:
          visitorSentCount > 1
            ? `Your ${visitorSentCount} lanterns are glowing safely in ${sky.name} — sealed until midnight.`
            : `Your lantern is glowing safely in ${sky.name} — sealed until midnight.`,
      };
    }

    if (isOwner) {
      return {
        tone: "eve" as const,
        icon: "eve" as const,
        pill: `${timeWord}!`,
        sub: null,
      };
    }

    return {
      tone: "eve" as const,
      icon: "eve" as const,
      pill: `${timeWord}, ${displayName}!`,
      sub: `You’re invited to seal a lantern wish in ${sky.name} before midnight.`,
    };
  }, [istHour, sky, visitorName, visitorSentCount, isOwner, isUnlocked]);

  const displayRockets = useMemo(
    () => (isDemo && previewWishes !== null ? rockets.slice(0, previewWishes) : rockets),
    [isDemo, previewWishes, rockets]
  );

  const rocketsPerPage =
    viewportTier === "mobile"
      ? ROCKETS_PER_PAGE_MOBILE
      : viewportTier === "tablet"
        ? ROCKETS_PER_PAGE_TABLET
        : ROCKETS_PER_PAGE;

  const activeSlots =
    viewportTier === "mobile"
      ? ROCKET_SLOTS_MOBILE
      : viewportTier === "tablet"
        ? ROCKET_SLOTS_TABLET
        : ROCKET_SLOTS;

  const totalPages = Math.max(1, Math.ceil(displayRockets.length / rocketsPerPage));
  const safePage = Math.min(page, totalPages - 1);

  const visibleRockets = useMemo(() => {
    const start = safePage * rocketsPerPage;
    return displayRockets.slice(start, start + rocketsPerPage);
  }, [displayRockets, safePage, rocketsPerPage]);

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
    const slot = activeSlots[slotIndex % activeSlots.length];
    canvasRef.current?.launchBurst({
      x: Math.min(0.86, Math.max(0.14, slot.x / 100)),
      y: Math.min(0.46, Math.max(0.16, slot.y / 100 + 0.08)),
      color: rocket.color,
      shape: rocket.shape,
      scale: 1.15,
    });
  }, [activeSlots]);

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
      triggerBurstForSlot(rocket, slotIndex);
      showToast(`Only the sky owner can unseal and read ${rocket.nickname}'s wish.`);
      return;
    }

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
        const wish = await revealWish(sky, rocket.id, {
          demoUnlocked: demoMidnight,
          alreadyLit: rocket.lit,
        });
        setRevealedWish(wish);
        if (!rocket.lit) {
          setRockets((prev) =>
            prev.map((r) =>
              r.id === rocket.id && !r.lit
                ? { ...r, lit: true, litAtMs: Date.now() }
                : r
            )
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg === "SEALED_BEFORE_MIDNIGHT" || msg.toLowerCase().includes("permission")) {
          setRevealError(
            "This wish is still sealed by the server until January 1, 2027, at 12:00 AM IST (UTC+5:30)."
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
      if (visibleRockets.length > 0) {
        const idx = Math.floor(Math.random() * visibleRockets.length);
        triggerBurstForSlot(visibleRockets[idx], idx);
        showToast("Every wish is glowing! Tap any lantern to re-read.");
      }
      return;
    }
    const targetPage = Math.floor(nextIdx / rocketsPerPage);
    const slotOnPage = nextIdx % rocketsPerPage;
    const target = rockets[nextIdx];
    setPage(targetPage);
    window.setTimeout(() => {
      void handleRocketTap(target, slotOnPage);
    }, targetPage !== safePage ? 160 : 20);
  };

  const handleSubmitWish = async (input: CreateWishInput) => {
    if (!sky) return;
    if (isUnlocked) {
      throw new Error(WISHES_CLOSED_MESSAGE);
    }
    try {
      const { rocket } = await submitWish(sky, input, { demoUnlocked: demoMidnight });
      setRockets((prev) => [rocket, ...prev]);
      setPage(0);

      // Remember visitor nickname locally for personalized returning greetings (zero extra DB reads)
      const cleanName = sanitizeVisitorName(input.nickname);
      if (cleanName) {
        const nextCount = visitorSentCount + 1;
        setVisitorName(cleanName);
        setVisitorSentCount(nextCount);
        try {
          window.localStorage.setItem(
            `mw_visitor_${skyId}`,
            JSON.stringify({ name: cleanName, sentCount: nextCount } satisfies StoredVisitor)
          );
        } catch {
          // Ignore storage quota errors.
        }
      }

      canvasRef.current?.launchBurst({
        x: 0.5,
        y: 0.28,
        color: rocket.color,
        shape: rocket.shape,
        scale: 1.05,
      });
      showToast(`Your lantern is sealed in ${sky.name} until midnight!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (!isDemo && msg.toLowerCase().includes("closed")) {
        setClockUnlocked(true);
      }
      throw err;
    }
  };

  // Incremental public-metadata sync (never fetches private wish text before midnight)
  const performIncrementalSync = useCallback(
    async (opts?: { manual?: boolean; isFinal?: boolean }) => {
      if (!sky || syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      if (opts?.manual) setSyncingRockets(true);
      setSyncError(false);

      try {
        const incoming = await fetchNewRocketsSince(sky, syncCursorMsRef.current);
        // Advance cursor strictly using server-returned timestamps (never local clock)
        let nextMax = syncCursorMsRef.current;
        for (const r of incoming) {
          if (r.createdAtMs > nextMax) nextMax = r.createdAtMs;
        }
        syncCursorMsRef.current = nextMax;

        let addedCount = 0;
        setRockets((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const newcomers = incoming.filter((r) => !existingIds.has(r.id));
          if (newcomers.length === 0) return prev;
          addedCount = newcomers.length;
          // Append newcomers to preserve existing lantern positions, lit status & pagination
          return [...prev, ...newcomers];
        });

        if (addedCount > 0) {
          showToast(
            `${addedCount} new lantern ${addedCount === 1 ? "wish" : "wishes"} floated into the sky!`
          );
        } else if (opts?.manual) {
          showToast("Sky is up to date.");
        }

        if (opts?.isFinal) {
          finalSyncDoneRef.current = true;
        }
      } catch {
        setSyncError(true);
        if (opts?.manual) {
          showToast("Could not refresh right now. Please try again.");
        }
      } finally {
        syncInFlightRef.current = false;
        if (opts?.manual) setSyncingRockets(false);
      }
    },
    [sky, showToast]
  );

  // Periodic 45s polling while tab is visible & submissions are open
  useEffect(() => {
    if (!sky) return;

    const stopTimer = () => {
      if (syncTimerRef.current !== null) {
        window.clearInterval(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };

    const startTimer = () => {
      stopTimer();
      if (isDemo || finalSyncDoneRef.current || isUnlocked || document.hidden) return;
      syncTimerRef.current = window.setInterval(() => {
        if (!document.hidden && !finalSyncDoneRef.current) {
          void performIncrementalSync();
        }
      }, WISH_SYNC_INTERVAL_MS);
    };

    // Perform one final sync when a sky transitions live from locked -> unlocked
    if (prevUnlockedRef.current === false && isUnlocked && !finalSyncDoneRef.current) {
      stopTimer();
      void performIncrementalSync({ isFinal: true });
    }
    prevUnlockedRef.current = isUnlocked;

    if (isUnlocked && finalSyncDoneRef.current) {
      stopTimer();
      return;
    }

    startTimer();

    const onVisibility = () => {
      if (document.hidden) {
        stopTimer();
      } else if (!finalSyncDoneRef.current && !isUnlocked && !isDemo) {
        void performIncrementalSync();
        startTimer();
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (isDemo && e.key === DEMO_STORE_KEY) {
        void performIncrementalSync();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);
    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
    };
  }, [sky, isDemo, isUnlocked, performIncrementalSync]);

  const handleDeleteRocket = async (rocket: Rocket) => {
    if (!sky) return;
    await deleteRocketAndWish(sky, rocket.id);
    setRockets((prev) => prev.filter((r) => r.id !== rocket.id));
    if (selectedRocket?.id === rocket.id) {
      setSelectedRocket(null);
      setRevealedWish(null);
    }
    setOwnerMenuRocketId(null);
    showToast(`Removed ${rocket.nickname}'s lantern.`);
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
    showToast("Report submitted for review. You can also delete this lantern.");
  };

  const handleQuickCopyCode = async () => {
    if (!sky?.shareCode) return;
    try {
      await navigator.clipboard.writeText(sky.shareCode);
      setCopiedCodeInline(true);
      showToast(`Sky code ${sky.shareCode} copied!`);
      window.setTimeout(() => setCopiedCodeInline(false), 2200);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = sky.shareCode;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        setCopiedCodeInline(true);
        showToast(`Sky code ${sky.shareCode} copied!`);
        window.setTimeout(() => setCopiedCodeInline(false), 2200);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleQuickWhatsApp = () => {
    if (!sky) return;
    let origin = "";
    try {
      origin = shareUrl ? new URL(shareUrl).origin : "";
    } catch {
      origin = "";
    }
    const msg = sky.shareCode
      ? `Add a secret lantern wish to "${sky.name}" for New Year's Eve! Open Midnight Wishes${origin ? ` (${origin})` : ""}, tap "Enter a Sky Code", and type: ${sky.shareCode}`
      : `Add a secret lantern wish to "${sky.name}" for New Year's Eve! It stays sealed until midnight: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const handleResetDemo = () => {
    const fresh = resetDemoState();
    setSky(fresh.sky);
    setRockets(fresh.rockets);
    setPage(0);
    setSelectedRocket(null);
    setRevealedWish(null);
    showToast("Demo sky refreshed with 15 lanterns.");
  };

  if (loading) {
    return (
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <SkyBackdrop />
        <div className="relative z-10 flex flex-col items-center gap-3">
          <Sparkles className="h-7 w-7 animate-pulse text-[#38bdf8]" />
          <p className="font-display text-lg text-[#e0f2fe]">Lighting up the sky…</p>
        </div>
      </div>
    );
  }

  if (notFound || !sky) {
    return (
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <SkyBackdrop />
        <div className="glass-panel relative z-10 max-w-sm rounded-3xl p-7">
          <BrandLogo className="mx-auto h-12 w-12" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#f8f6ff]">
            Sky Not Found
          </h1>
          <p className="mt-2 text-sm text-[#a6abcf]">
            This link may be mistyped or the sky was removed by its owner.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/s/demo-aurora-2027"
              className="btn-electric rounded-xl px-4 py-2.5 text-sm font-bold"
            >
              Explore Demo Sky
            </Link>
            <Link
              href="/"
              className="btn-ghost-glow rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex min-h-[100dvh] flex-col overflow-x-clip transition-colors duration-700 ${
        isUnlocked ? "midnight-gold" : ""
      }`}
    >
      <SkyBackdrop
        festiveGlow={isUnlocked}
        finaleIntensity={finaleIntensity}
        auroraPlacement="sky"
        wishCount={displayRockets.length}
      />

      {/* Always-visible atmospheric city skyline anchored right beneath the aurora lights */}
      <div
        className="bg-layer-fixed z-[5] flex items-end transition-opacity duration-700 ease-out"
        style={{ opacity: Math.max(0.28, 1 - finaleIntensity * 0.55) }}
        aria-hidden="true"
      >
        <CitySkyline isMidnight={isUnlocked} />
      </div>

      {/* Full-screen firework burst canvas (rises cleanly during the midnight celebration finale) */}
      <div className={`bg-layer-fixed ${midnightPhase === "celebration" ? "z-[45]" : "z-20"}`}>
        <FireworkCanvas ref={canvasRef} />
      </div>

      {/* Top Navigation Bar */}
      <header className="safe-pt relative z-30 mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 pb-2 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex min-w-0 items-center gap-2 rounded-full border border-[#a855f7]/25 bg-[#0a0724]/70 py-1 pl-1 pr-3 backdrop-blur-md transition hover:border-[#38bdf8]/55 hover:shadow-[0_0_16px_rgba(56,189,248,0.2)]"
        >
          <BrandLogo className="h-7 w-7 shrink-0 transition-transform duration-300 group-hover:scale-105" />
          <span className="truncate font-display text-sm font-semibold text-[#f4f2ff]">
            Midnight Wishes
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isOwner && (
            <button
              type="button"
              onClick={() => setShareOpen((v) => !v)}
              className="btn-electric inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold tracking-wide sm:px-4"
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

      {/* Main panoramic responsive stage */}
      <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 sm:px-6 lg:px-8">
        {/* Demo mode controls */}
        {isDemo && (
          <div className="mt-1.5">
            <DemoToolbar
              demoRole={demoRole}
              demoMidnight={demoMidnight}
              onToggleRole={setDemoRole}
              onToggleMidnight={(val) => {
                setDemoSimActive(false);
                clearFinaleTimers();
                setMidnightPhase("idle");
                setDemoMidnight(val);
              }}
              onTestFinale={handleTestFinale}
              onReset={handleResetDemo}
            />
          </div>
        )}

        {/* Collapsible owner share drawer */}
        {isOwner && shareOpen && (
          <div className="animate-sheet-up glass-panel mx-auto mt-3 w-full max-w-lg rounded-2xl border-[#a855f7]/35 p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-sm font-semibold text-[#e0f2fe]">
                {sky.shareCode
                  ? "Share this 4-digit code with friends"
                  : "Invite friends to add lanterns"}
              </p>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#a855f7]/25 bg-white/5 text-[#c8cbe8] transition hover:border-[#38bdf8]/60 hover:bg-white/12 hover:text-white active:scale-95"
                aria-label="Close share panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ShareBar skyName={sky.name} shareUrl={shareUrl} shareCode={sky.shareCode} />
          </div>
        )}

        {/* Compact Option A Hero Strip (stacks on mobile, single horizontal band on laptop) */}
        <section className="animate-fade-up mt-2.5 text-center sm:mt-3">
          {/* Personalized visitor greeting pill */}
          {greeting && (
            <div className="mb-2 flex flex-col items-center gap-1">
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide backdrop-blur-md sm:text-[13px] ${
                  greeting.tone === "midnight"
                    ? "border-[#fde68a]/55 bg-[#26180c]/55 text-[#fef3c7] shadow-[0_0_20px_rgba(245,208,118,0.22)]"
                    : greeting.tone === "returning"
                      ? "border-[#c084fc]/50 bg-[#180e3a]/85 text-[#e9d5ff] shadow-[0_0_18px_rgba(168,85,247,0.22)]"
                      : "border-[#38bdf8]/45 bg-[#0d1033]/82 text-[#bae6fd] shadow-[0_0_18px_rgba(56,189,248,0.18)]"
                }`}
              >
                <Sparkles
                  className={`h-3.5 w-3.5 ${
                    greeting.tone === "midnight"
                      ? "text-[#fde68a]"
                      : greeting.tone === "returning"
                        ? "text-[#d8b4fe]"
                        : "text-[#7dd3fc]"
                  }`}
                  aria-hidden="true"
                />
                <span>{greeting.pill}</span>
              </div>
              {greeting.sub && (
                <p className="max-w-lg px-2 text-xs leading-relaxed text-[#d2dcf4] sm:text-[13px]">
                  {greeting.sub}
                </p>
              )}
            </div>
          )}

          {/* Title + 4-Digit Sky Code + Countdown arranged cleanly in one balanced row on laptop */}
          <div className="flex flex-col items-center justify-center gap-3 lg:flex-row lg:flex-wrap lg:gap-5">
            <div className="text-center lg:text-left">
              <h1
                className={`font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[34px] ${
                  isUnlocked
                    ? "text-[#fffbeb] drop-shadow-[0_4px_26px_rgba(245,208,118,0.34)]"
                    : "text-[#f8f6ff] drop-shadow-[0_4px_24px_rgba(124,58,237,0.35)]"
                }`}
              >
                {sky.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] text-[#c4c9e8] lg:justify-start lg:text-sm">
                <span>
                  {displayRockets.length} {displayRockets.length === 1 ? "lantern" : "lanterns"} in the sky
                </span>
                {isUnlocked && isOwner && displayRockets.length > 0 && (
                  <>
                    <span className="text-[#a855f7]/60">·</span>
                    <span className="font-semibold text-[#7dd3fc]">
                      {litCount}/{displayRockets.length} opened
                    </span>
                  </>
                )}
                {(() => {
                  const evo = getSkyEvolution(displayRockets.length);
                  const tooltip = evo.wishesToNext
                    ? `${evo.tagline} · ${evo.wishesToNext} more ${evo.wishesToNext === 1 ? "wish" : "wishes"} to reach ${evo.nextStageName}`
                    : evo.tagline;
                  return (
                    <span
                      title={tooltip}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide backdrop-blur-sm transition-colors duration-700 ${evo.badgeClass}`}
                    >
                      <Sparkles className="h-3 w-3 shrink-0" style={{ color: evo.accentColor }} aria-hidden="true" />
                      {evo.name}
                    </span>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => void performIncrementalSync({ manual: true })}
                  disabled={syncingRockets}
                  title={syncError ? "Sync failed — tap to retry" : "Check for new wishes"}
                  aria-label="Check for new wishes"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-sm transition active:scale-95 disabled:opacity-50 ${
                    syncError
                      ? "border-amber-300/55 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                      : "border-white/15 bg-[#0a0822]/70 text-[#b8bee0] hover:border-[#38bdf8]/60 hover:text-[#e0f2fe]"
                  }`}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncingRockets ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            {/* Prominent enlarged 4-digit Sky Code + instant Share strip for owners */}
            {isOwner && sky.shareCode && (
              <div
                className={`glass-panel animate-glow-pulse flex w-full max-w-md flex-col items-center justify-between gap-2.5 rounded-2xl px-4 py-2.5 sm:flex-row sm:px-4 sm:py-2.5 lg:w-auto lg:max-w-none lg:gap-3.5 ${
                  isUnlocked ? "border-[#f5d076]/50" : "border-[#38bdf8]/45"
                }`}
              >
                <div className="flex flex-col items-center sm:items-start">
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${
                      isUnlocked ? "text-[#fde68a]" : "text-[#b6d5fa]"
                    }`}
                  >
                    Sky Code
                  </span>
                  <span className="electric-shimmer-text font-display text-2xl font-bold leading-none tracking-[0.22em] tabular-nums sm:text-[28px]">
                    {sky.shareCode}
                  </span>
                </div>

                <div className="flex w-full items-center justify-center gap-2 sm:w-auto sm:justify-end">
                  <button
                    type="button"
                    onClick={() => void handleQuickCopyCode()}
                    className="btn-electric inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[13px] font-bold sm:flex-none"
                    aria-label="Copy 4-digit sky code"
                  >
                    {copiedCodeInline ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Code
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickWhatsApp}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/22 px-3.5 py-1.5 text-[13px] font-semibold text-emerald-100 transition hover:border-emerald-300/75 hover:bg-emerald-500/32 active:scale-95 sm:flex-none"
                    aria-label="Share code on WhatsApp"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-300" />
                    WhatsApp
                  </button>
                </div>
              </div>
            )}

            {/* Countdown before midnight */}
            {!isUnlocked && (
              <CountdownTimer
                unlockAtMs={sky.unlockAtMs}
                timeZone={sky.timeZone}
                forceUnlocked={isUnlocked}
              />
            )}
          </div>

          {/* Primary Action CTA placed cleanly ABOVE the aurora & lanterns — zero scroll, zero overlap */}
          <div className="mx-auto mt-3.5 flex w-full max-w-md flex-wrap items-center justify-center gap-2.5 sm:max-w-lg">
            {isUnlocked ? (
              isOwner ? (
                <button
                  type="button"
                  onClick={handleBurstNext}
                  className="btn-electric flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3 text-[15px] font-bold tracking-wide sm:flex-none sm:px-7"
                >
                  <Sparkles className="h-4 w-4" />
                  {litCount < rockets.length
                    ? `Burst Next Wish (${rockets.length - litCount} left)`
                    : "Replay a Lantern"}
                </button>
              ) : (
                <div
                  role="status"
                  className="glass-panel inline-flex items-center gap-2 rounded-2xl border-[#fde68a]/45 bg-[#1e160d]/70 px-5 py-3 text-center text-sm font-semibold text-[#fef3c7] shadow-[0_0_24px_rgba(245,208,118,0.18)]"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#fde68a]" aria-hidden="true" />
                  <span>{WISHES_CLOSED_MESSAGE}</span>
                </div>
              )
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="btn-electric flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3 text-[15px] font-bold tracking-wide sm:flex-none sm:px-8"
                >
                  <Sparkles className="h-4 w-4" />
                  Send a Lantern Wish
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => setShareOpen((v) => !v)}
                    className="inline-flex h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#38bdf8]/50 bg-[#0f1c47]/90 px-4 text-sm font-bold text-[#e0f2fe] shadow-[0_0_20px_rgba(56,189,248,0.2)] transition hover:border-[#38bdf8]/80 hover:bg-[#172863] active:scale-95"
                  >
                    <Share2 className="h-4 w-4 text-[#7dd3fc]" />
                    Share
                  </button>
                )}
              </>
            )}
          </div>
        </section>

        {/* Rocket Sky Stage (6 mobile, 8 tablet, 12 desktop — zero overlap) */}
        <section
          className="relative mt-2 min-h-[380px] flex-1 sm:min-h-[360px] lg:min-h-[310px]"
          aria-label="New Year lantern sky"
        >
          {displayRockets.length === 0 ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-6 text-center">
              <div className="animate-glow-pulse rounded-full border border-[#a855f7]/40 bg-[#140e38]/75 p-4">
                <Sparkles className="h-7 w-7 text-[#7dd3fc]" />
              </div>
              <p className="mt-4 font-display text-xl text-[#f4f2ff] sm:text-2xl">
                The sky is waiting for its first spark
              </p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#bcc2e3] sm:text-[15px]">
                {isOwner
                  ? "Share your 4-digit code above so friends can send up sealed New Year wishes."
                  : "Be the first to send a lantern wish into this sky!"}
              </p>
            </div>
          ) : (
            <>
              {visibleRockets.map((rocket, idx) => {
                const slot = activeSlots[idx % activeSlots.length];
                const palette = COLOR_MAP[rocket.color];
                const isLaunching = launchingId === rocket.id;
                const menuOpen = ownerMenuRocketId === rocket.id && isOwner && !isUnlocked;

                return (
                  <div
                    key={rocket.id}
                    className={`absolute flex flex-col items-center ${
                      isLaunching
                        ? "animate-rocket-launch z-30"
                        : menuOpen
                          ? "animate-rocket-sway z-40"
                          : "animate-rocket-sway z-10 hover:z-20"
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
                      className="group relative flex flex-col items-center rounded-2xl p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
                      aria-label={
                        isUnlocked
                          ? isOwner
                            ? `${rocket.lit ? "Re-read" : "Burst"} ${rocket.nickname}'s lantern wish`
                            : `${rocket.nickname}'s lantern`
                          : `${rocket.nickname}'s sealed wish lantern`
                      }
                    >
                      {/* Hover ambient glow halo matching rocket color */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-2 rounded-full opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-65"
                        style={{ backgroundColor: palette.primary }}
                      />

                      <div
                        className="relative transition-transform duration-300 ease-out group-hover:scale-115 group-active:scale-95"
                        style={{ transform: `scale(${slot.scale})` }}
                      >
                        <RocketGlyph
                          color={rocket.color}
                          shape={rocket.shape}
                          lit={isUnlocked && rocket.lit}
                          readyToBurst={isUnlocked && !rocket.lit}
                          className="h-16 w-12 sm:h-[72px] sm:w-[54px] lg:h-[78px] lg:w-[58px]"
                        />
                      </div>

                      {/* Lock pill before midnight, glowing tag after */}
                      <span
                        title={rocket.nickname}
                        className={`relative mt-1 inline-flex max-w-[110px] items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md transition duration-300 sm:max-w-[128px] sm:text-xs lg:max-w-[136px] ${
                          isUnlocked && !rocket.lit
                            ? "border-[#f5d076]/65 bg-[#120e3a]/90 text-[#fef3c7] shadow-[0_0_16px_rgba(245,208,118,0.3)] group-hover:border-[#fde68a]"
                            : isUnlocked && rocket.lit
                              ? "border-[#f5d076]/30 bg-[#09061f]/80 text-[#e6dfc8] group-hover:border-[#f5d076]/60"
                              : "border-[#a855f7]/25 bg-[#08051c]/82 text-[#e2e0f8] group-hover:border-[#38bdf8]/55 group-hover:text-white"
                        }`}
                      >
                        {!isUnlocked && (
                          <Lock className="h-2.5 w-2.5 shrink-0 text-[#c084fc]" aria-hidden="true" />
                        )}
                        <span className="truncate">{rocket.nickname}</span>
                      </span>
                    </button>

                    {/* Owner quick-moderation popover for unlit sealed rockets */}
                    {menuOpen && (
                      <div className="animate-sheet-up glass-panel relative z-40 mt-1.5 flex items-center gap-1.5 rounded-full border-[#a855f7]/45 px-2.5 py-1.5 shadow-xl">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReportTarget(rocket);
                            setOwnerMenuRocketId(null);
                          }}
                          className="inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/18 active:scale-95"
                          aria-label={`Report ${rocket.nickname}'s lantern`}
                        >
                          <Flag className="h-3 w-3" />
                          Report
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(rocket);
                            setOwnerMenuRocketId(null);
                          }}
                          className="inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-400/18 active:scale-95"
                          aria-label={`Delete ${rocket.nickname}'s lantern`}
                        >
                          <Trash2 className="h-3 w-3" />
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
                    className="btn-ghost-glow absolute left-0 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[#e0f2fe] disabled:opacity-25"
                    aria-label="Previous lanterns page"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={safePage >= totalPages - 1}
                    className="btn-ghost-glow absolute right-0 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[#e0f2fe] disabled:opacity-25"
                    aria-label="Next lanterns page"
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
          <div className="relative z-20 mb-2 mt-2 flex items-center justify-center gap-2 pb-16 sm:pb-24 lg:pb-28">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPage(i)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === safePage
                    ? "w-7 bg-gradient-to-r from-[#a855f7] to-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.6)]"
                    : "w-2 bg-white/25 hover:bg-[#a855f7]/60"
                }`}
                aria-label={`Go to sky page ${i + 1}`}
              />
            ))}
            <span className="ml-1 text-[11px] font-medium tabular-nums text-[#b2b7d9]">
              {safePage + 1} / {totalPages}
            </span>
          </div>
        )}
      </main>

      {/* Minimal footer tucked cleanly at the base of the skyline */}
      <footer className="safe-pb relative z-20 px-4 pb-3 pt-2 text-center sm:px-6">
        <div className="mx-auto flex items-center justify-center gap-3.5 text-[13px] text-[#c2c7e6]">
          <Link href="/dashboard" className="font-medium transition hover:text-[#7dd3fc]">
            Create your own sky
          </Link>
          <span className="text-[#a855f7]/60">·</span>
          <Link href="/privacy" className="font-medium transition hover:text-[#7dd3fc]">
            Privacy
          </Link>
        </div>
      </footer>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-sheet-up glass-panel fixed left-1/2 top-20 z-50 max-w-[90vw] -translate-x-1/2 rounded-full border-[#38bdf8]/45 px-4 py-2 text-center text-xs font-medium text-[#e0f2fe] shadow-[0_12px_32px_rgba(0,0,0,0.6),0_0_22px_rgba(56,189,248,0.22)]"
        >
          {toast}
        </div>
      )}

      {/* Modals */}
      <WishComposerModal
        open={composerOpen}
        sky={sky}
        isClosed={isUnlocked}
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

      <MidnightExperienceOverlay
        phase={midnightPhase}
        secondsLeft={midnightSecondsLeft}
        year={sky.year}
        skyName={sky.name}
        onDismiss={handleDismissMidnight}
      />
    </div>
  );
}
