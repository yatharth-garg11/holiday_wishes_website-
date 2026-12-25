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
        className={`inline-flex items-center gap-2 rounded-full border border-[#f5d076]/45 bg-[#f5d076]/15 px-3.5 py-1.5 text-[#fff2c2] shadow-[0_0_24px_rgba(245,208,118,0.2)] ${
          compact ? "text-xs" : "text-sm"
        }`}
      >
        <Sparkles className="h-3.5 w-3.5 text-[#f5d076]" aria-hidden="true" />
        <span className="font-semibold tracking-wide">It&apos;s Midnight — Wishes Unlocked</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className="inline-flex items-center gap-2 rounded-full border border-[#f5d076]/28 bg-[#0b1330]/80 px-3 py-1 text-xs text-[#e7e2d5] backdrop-blur-md"
        aria-live="off"
      >
        <Lock className="h-3 w-3 shrink-0 text-[#f5d076]" aria-hidden="true" />
        <span className="tabular-nums font-semibold tracking-wider text-[#f8e7b2]">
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
    <div className="flex flex-col items-center gap-2">
      <div
        className="glass-panel inline-flex items-center gap-2 rounded-2xl px-3.5 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.42)] sm:gap-3 sm:px-5 sm:py-3"
        role="timer"
        aria-label={`Countdown to midnight in ${timeZone}`}
      >
        {units.map((u, i) => (
          <React.Fragment key={u.label}>
            <div className="flex min-w-[44px] flex-col items-center sm:min-w-[52px]">
              <span className="tabular-nums font-display text-2xl font-semibold leading-none text-[#fbe7ad] sm:text-3xl">
                {u.value}
              </span>
              <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#9eb0d1]">
                {u.label}
              </span>
            </div>
            {i < units.length - 1 && (
              <span className="pb-3 text-lg font-light text-[#f5d076]/45" aria-hidden="true">
                :
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
      <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#c3d0ea]/85">
        <Lock className="h-3 w-3 text-[#f5d076]" aria-hidden="true" />
        <span>Sealed until {dateLabel}</span>
      </div>
    </div>
  );
}
