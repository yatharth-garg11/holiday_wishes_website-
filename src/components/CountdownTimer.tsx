"use client";

import React, { useEffect, useState } from "react";
import { Lock, Sparkles } from "lucide-react";
import { formatUnlockDateLabel, getCountdownParts } from "@/lib/time";

interface CountdownTimerProps {
  unlockAtMs: number;
  timeZone: string;
  /** Optional override for demo mode midnight toggle. */
  forceUnlocked?: boolean;
  compact?: boolean;
  onUnlock?: () => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function CountdownTimer({
  unlockAtMs,
  timeZone,
  forceUnlocked = false,
  compact = false,
  onUnlock,
}: CountdownTimerProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const initial = window.setTimeout(() => setNowMs(Date.now()), 0);
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(id);
    };
  }, []);

  const parts =
    nowMs === null
      ? { days: 0, hours: 0, minutes: 0, seconds: 0, isUnlocked: forceUnlocked, totalMs: 0 }
      : getCountdownParts(unlockAtMs, nowMs);

  const unlocked = forceUnlocked || parts.isUnlocked;

  useEffect(() => {
    if (unlocked && onUnlock) onUnlock();
  }, [unlocked, onUnlock]);

  const dateLabel = formatUnlockDateLabel(unlockAtMs, timeZone);

  if (unlocked) {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-full border border-[#f5d076]/55 bg-gradient-to-r from-[#f5d076]/18 via-[#7c3aed]/24 to-[#0ea5e9]/20 px-4 py-1.5 text-[#fef3c7] shadow-[0_0_24px_rgba(245,208,118,0.26)] backdrop-blur-md ${
          compact ? "text-xs sm:text-[13px]" : "text-sm sm:text-[15px]"
        }`}
      >
        <Sparkles className="h-3.5 w-3.5 text-[#fde68a]" aria-hidden="true" />
        <span className="font-semibold tracking-wide">
          <span className="hidden sm:inline">It&apos;s Midnight — </span>Wishes Unlocked
        </span>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className="inline-flex items-center gap-1.5 rounded-full border border-[#a855f7]/35 bg-[#0c0929]/80 px-3.5 py-1.5 text-[13px] text-[#e6e2ff] shadow-[0_0_16px_rgba(124,58,237,0.2)] backdrop-blur-md sm:text-sm"
        aria-live="off"
      >
        <Lock className="h-3 w-3 shrink-0 text-[#38bdf8]" aria-hidden="true" />
        <span className="tabular-nums font-semibold tracking-wider text-[#bae6fd]">
          {nowMs === null
            ? "--d --:--:--"
            : `${parts.days > 0 ? `${parts.days}d ` : ""}${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`}
        </span>
      </div>
    );
  }

  const units = [
    { label: "Days", value: nowMs === null ? "--" : pad(parts.days) },
    { label: "Hrs", value: nowMs === null ? "--" : pad(parts.hours) },
    { label: "Min", value: nowMs === null ? "--" : pad(parts.minutes) },
    { label: "Sec", value: nowMs === null ? "--" : pad(parts.seconds) },
  ];

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className="glass-panel animate-glow-pulse inline-flex items-center gap-2 rounded-2xl border-[#a855f7]/35 px-4 py-3 sm:gap-3.5 sm:px-6 sm:py-3.5"
        role="timer"
        aria-label={`Countdown to midnight in ${timeZone}`}
      >
        {units.map((u, i) => (
          <React.Fragment key={u.label}>
            <div className="flex min-w-[44px] flex-col items-center sm:min-w-[56px]">
              <span className="electric-shimmer-text tabular-nums font-display text-2xl font-semibold leading-none sm:text-4xl">
                {u.value}
              </span>
              <span className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.15em] text-[#b8bee0] sm:text-xs">
                {u.label}
              </span>
            </div>
            {i < units.length - 1 && (
              <span
                className="animate-colon-pulse pb-3.5 text-lg font-light text-[#38bdf8]/70 sm:text-2xl"
                aria-hidden="true"
              >
                :
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
      <div className="flex items-center gap-1.5 text-[13px] font-medium tracking-wide text-[#c8cee9]">
        <Lock className="h-3.5 w-3.5 text-[#c084fc]" aria-hidden="true" />
        <span>Sealed until {dateLabel}</span>
      </div>
    </div>
  );
}
