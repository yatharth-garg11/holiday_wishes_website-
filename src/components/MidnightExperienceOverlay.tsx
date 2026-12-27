"use client";

import React from "react";
import { Sparkles, X } from "lucide-react";

interface MidnightExperienceOverlayProps {
  phase: "idle" | "countdown" | "celebration";
  secondsLeft: number;
  year: number;
  skyName: string;
  onDismiss: () => void;
}

const RING_RADIUS = 132;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function MidnightExperienceOverlay({
  phase,
  secondsLeft,
  year,
  skyName,
  onDismiss,
}: MidnightExperienceOverlayProps) {
  if (phase === "idle") return null;

  if (phase === "celebration") {
    return (
      <div
        className="fixed inset-0 z-40 flex flex-col items-center justify-center px-5 text-center"
        role="dialog"
        aria-modal="true"
        aria-label={`Happy New Year ${year}`}
      >
        {/* Subtle soft blur + warm radial darkening behind the text (fireworks at z-[45] stay crisp!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 backdrop-blur-[4px] transition-all duration-700 ease-out sm:backdrop-blur-[5px]"
          style={{
            background:
              "radial-gradient(ellipse 72% 52% at 50% 50%, rgba(4, 3, 14, 0.64) 0%, rgba(4, 3, 14, 0.32) 64%, rgba(4, 3, 14, 0.16) 100%)",
          }}
        />

        <div className="animate-new-year-banner relative z-10 flex flex-col items-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#fde68a]/50 bg-[#120e36]/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#fde68a] shadow-[0_0_24px_rgba(245,208,118,0.28)]">
            <Sparkles className="h-3.5 w-3.5 text-[#fde68a]" />
            It&apos;s Midnight
          </div>

          <h2 className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#fffbeb] drop-shadow-[0_6px_32px_rgba(245,208,118,0.45)] sm:text-6xl lg:text-7xl">
            Happy New Year
          </h2>
          <p className="electric-shimmer-text mt-1 font-display text-6xl font-bold leading-none tracking-[0.12em] sm:text-8xl lg:text-9xl">
            {year}
          </p>

          <p className="mt-4 max-w-sm text-xs font-medium tracking-wide text-[#e8eeff] sm:text-sm">
            Every sealed lantern in <strong className="text-[#fde68a]">{skyName}</strong> is
            now unlocked.
          </p>

          <button
            type="button"
            onClick={onDismiss}
            className="btn-electric mt-7 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#fde68a]/55 px-7 py-3.5 text-sm font-bold tracking-wide"
          >
            <Sparkles className="h-4 w-4 text-[#fde68a]" />
            Open Your Wishes
          </button>
        </div>
      </div>
    );
  }

  // Final 10 seconds full-screen countdown
  const clampedSec = Math.max(1, Math.min(10, secondsLeft));
  const progress = clampedSec / 10;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);
  const darknessOpacity = 0.24 + (1 - progress) * 0.42;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center px-5 text-center"
      role="timer"
      aria-live="assertive"
      aria-label={`${clampedSec} seconds until midnight ${year}`}
    >
      {/* Progressive hush darkening + consistent subtle blur so the 10s countdown stands out cleanly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 backdrop-blur-[5px] transition-colors duration-700 ease-out sm:backdrop-blur-[6px]"
        style={{ backgroundColor: `rgba(2, 1, 8, ${darknessOpacity.toFixed(2)})` }}
      />

      {/* Skip control in top corner */}
      <div className="safe-pt absolute right-4 top-2 z-20 sm:right-6">
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/20 bg-[#0d0a26]/80 px-3.5 py-1.5 text-xs font-semibold text-[#d6daf2] transition hover:border-[#fde68a]/60 hover:text-white active:scale-95"
        >
          <X className="h-3.5 w-3.5" />
          Skip
        </button>
      </div>

      {/* Centered giant countdown numeral with depleting SVG ring */}
      <div className="relative z-10 flex flex-col items-center">
        <span className="mb-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#bae6fd] sm:text-xs">
          Seconds to {year}
        </span>

        <div className="relative flex h-[280px] w-[280px] items-center justify-center sm:h-[320px] sm:w-[320px]">
          <svg
            viewBox="0 0 300 300"
            className="absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="midnightRingGrad" x1="0" y1="0" x2="300" y2="300" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#FDE68A" />
              </linearGradient>
            </defs>
            <circle
              cx="150"
              cy="150"
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="3"
            />
            <circle
              cx="150"
              cy="150"
              r={RING_RADIUS}
              fill="none"
              stroke="url(#midnightRingGrad)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
          </svg>

          <span
            key={clampedSec}
            className={`animate-countdown-pop font-display font-bold tabular-nums leading-none ${
              clampedSec <= 3
                ? "text-[128px] text-[#fffbeb] drop-shadow-[0_0_40px_rgba(253,230,138,0.8)] sm:text-[152px]"
                : "text-[120px] text-[#f4f2ff] drop-shadow-[0_0_32px_rgba(56,189,248,0.55)] sm:text-[144px]"
            }`}
          >
            {clampedSec}
          </span>
        </div>

        <p className="mt-6 text-xs font-medium tracking-wide text-[#a9bce0] sm:text-sm">
          {skyName} · Get ready to burst open your wishes
        </p>
      </div>
    </div>
  );
}
