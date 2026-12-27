"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { FireworkCanvas, type FireworkCanvasHandle } from "@/components/FireworkCanvas";
import { MidnightExperienceOverlay } from "@/components/MidnightExperienceOverlay";
import { needsEmailVerification } from "@/lib/auth";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { fetchOwnerSkies } from "@/lib/repository";
import { getMidnightUtcMs } from "@/lib/time";

const TARGET_YEAR = 2027;
const TARGET_TIMEZONE = "Asia/Kolkata";
const ARRIVAL_COUNTDOWN_SECONDS = 3;
const SEEN_STORAGE_KEY = "mw_nye_2027_seen";

interface ResolvedSky {
  id: string;
  name: string;
}

/**
 * First-visit post-midnight New Year greeting.
 * Triggers once per browser the first time a user opens the site at or after
 * Jan 1, 2027 00:00 IST — plays the exact same MidnightExperienceOverlay and
 * 5-act synchronized firework finale as Test 10s, with a 3-second countdown.
 */
export function NewYearArrivalExperience() {
  const pathname = usePathname();
  const router = useRouter();

  const [phase, setPhase] = useState<"idle" | "countdown" | "celebration">("idle");
  const [secondsLeft, setSecondsLeft] = useState(ARRIVAL_COUNTDOWN_SECONDS);
  const [targetSky, setTargetSky] = useState<ResolvedSky | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const canvasRef = useRef<FireworkCanvasHandle | null>(null);
  const finaleTimersRef = useRef<number[]>([]);
  const checkedRef = useRef(false);

  const clearFinaleTimers = useCallback(() => {
    for (const tid of finaleTimersRef.current) {
      window.clearTimeout(tid);
    }
    finaleTimersRef.current = [];
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    const id = window.setTimeout(sync, 0);
    mq.addEventListener("change", sync);
    return () => {
      window.clearTimeout(id);
      mq.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => clearFinaleTimers, [clearFinaleTimers]);

  // Same 5-act synchronized firework display used by the Test 10s feature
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

  // Trigger once on the user's first visit at or after midnight (Jan 1, 2027 IST),
  // or immediately when `?previewNewYear=1` is in the URL (without marking it seen).
  useEffect(() => {
    if (checkedRef.current) return;
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/privacy")) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const isPreview = params.get("previewNewYear") === "1";

    if (!isPreview) {
      const midnightMs = getMidnightUtcMs(TARGET_YEAR, TARGET_TIMEZONE);
      if (Date.now() < midnightMs) {
        return;
      }

      let alreadySeen = false;
      try {
        alreadySeen = window.localStorage.getItem(SEEN_STORAGE_KEY) === "1";
      } catch {
        alreadySeen = false;
      }
      if (alreadySeen) {
        checkedRef.current = true;
        return;
      }

      checkedRef.current = true;
      try {
        window.localStorage.setItem(SEEN_STORAGE_KEY, "1");
      } catch {
        // Proceed even if storage is restricted.
      }
    } else {
      checkedRef.current = true;
    }

    const startTimer = window.setTimeout(() => {
      setSecondsLeft(ARRIVAL_COUNTDOWN_SECONDS);
      setPhase("countdown");
    }, 0);

    // Resolve the signed-in owner's sky only when the post-midnight experience activates.
    let unsub: (() => void) | undefined;
    if (isFirebaseConfigured()) {
      const services = getFirebaseServices();
      if (services) {
        unsub = onAuthStateChanged(services.auth, (user) => {
          unsub?.();
          unsub = undefined;
          if (!user || needsEmailVerification(user)) return;
          fetchOwnerSkies(user.uid)
            .then((list) => {
              if (list[0]) {
                setTargetSky({ id: list[0].id, name: list[0].name });
              }
            })
            .catch(() => undefined);
        });
      }
    }

    return () => {
      window.clearTimeout(startTimer);
      unsub?.();
    };
  }, [pathname]);

  // 3-second countdown ticker
  useEffect(() => {
    if (phase !== "countdown") return;
    if (secondsLeft <= 0) {
      const doneTimer = window.setTimeout(() => {
        setPhase("celebration");
        launchGrandFinale();
      }, 0);
      return () => window.clearTimeout(doneTimer);
    }
    const tickTimer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(tickTimer);
  }, [phase, secondsLeft, launchGrandFinale]);

  const handleSkip = useCallback(() => {
    clearFinaleTimers();
    setPhase("idle");
  }, [clearFinaleTimers]);

  const handleOpenWishes = useCallback(() => {
    clearFinaleTimers();
    setPhase("idle");

    if (targetSky) {
      const destination = `/s/${targetSky.id}`;
      if (pathname !== destination) {
        router.push(destination);
      }
      return;
    }

    // If the user is already viewing a sky page, simply reveal it underneath.
    if (pathname?.startsWith("/s/")) {
      return;
    }

    router.push("/dashboard");
  }, [clearFinaleTimers, pathname, router, targetSky]);

  if (phase === "idle") return null;

  return (
    <>
      {/* Full-screen firework burst canvas above the celebration blur */}
      <div
        className={`bg-layer-fixed ${phase === "celebration" ? "z-[45]" : "z-30"}`}
        aria-hidden="true"
      >
        <FireworkCanvas ref={canvasRef} className="h-full w-full" />
      </div>

      <MidnightExperienceOverlay
        phase={phase}
        secondsLeft={secondsLeft}
        countdownTotal={ARRIVAL_COUNTDOWN_SECONDS}
        year={TARGET_YEAR}
        skyName={targetSky?.name ?? "your sky"}
        onDismiss={handleOpenWishes}
        onSkip={handleSkip}
      />
    </>
  );
}
