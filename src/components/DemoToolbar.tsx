"use client";

import React from "react";
import { Clock, Eye, RotateCcw, Sparkles, UserCheck } from "lucide-react";

interface DemoToolbarProps {
  demoRole: "visitor" | "owner";
  demoMidnight: boolean;
  onToggleRole: (role: "visitor" | "owner") => void;
  onToggleMidnight: (midnight: boolean) => void;
  onTestFinale?: () => void;
  onReset: () => void;
}

/**
 * Shown strictly on Demo Mode skies so anyone previewing the app can
 * flip between Visitor/Owner and Before/At Midnight states without waiting for Jan 1.
 */
export function DemoToolbar({
  demoRole,
  demoMidnight,
  onToggleRole,
  onToggleMidnight,
  onTestFinale,
  onReset,
}: DemoToolbarProps) {
  return (
    <div className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#a855f7]/35 bg-[#0a0724]/85 px-2.5 py-1 text-[10px] font-semibold text-[#e2e0f8] shadow-[0_6px_24px_rgba(0,0,0,0.45),0_0_20px_rgba(124,58,237,0.18)] backdrop-blur-md">
      <span className="px-1.5 uppercase tracking-[0.16em] text-[#7dd3fc]">Demo</span>

      <button
        type="button"
        onClick={() => onToggleRole(demoRole === "owner" ? "visitor" : "owner")}
        className={`inline-flex min-h-[30px] items-center gap-1 rounded-full px-3 py-1 transition active:scale-95 ${
          demoRole === "owner"
            ? "border border-[#a855f7]/50 bg-[#a855f7]/25 text-[#f3e8ff] shadow-[0_0_12px_rgba(168,85,247,0.3)]"
            : "border border-transparent bg-white/8 text-[#c9cceb] hover:bg-white/14"
        }`}
        aria-label="Toggle between visitor and owner view"
      >
        {demoRole === "owner" ? (
          <>
            <UserCheck className="h-3 w-3 text-[#d8b4fe]" />
            Owner
          </>
        ) : (
          <>
            <Eye className="h-3 w-3" />
            Visitor
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => onToggleMidnight(!demoMidnight)}
        className={`inline-flex min-h-[30px] items-center gap-1 rounded-full px-3 py-1 transition active:scale-95 ${
          demoMidnight
            ? "border border-[#38bdf8]/55 bg-[#0ea5e9]/25 text-[#e0f2fe] shadow-[0_0_12px_rgba(56,189,248,0.35)]"
            : "border border-transparent bg-white/8 text-[#c9cceb] hover:bg-white/14"
        }`}
        aria-label="Toggle between before midnight and at midnight"
      >
        {demoMidnight ? (
          <>
            <Sparkles className="h-3 w-3 text-[#7dd3fc]" />
            Midnight
          </>
        ) : (
          <>
            <Clock className="h-3 w-3" />
            Before 12am
          </>
        )}
      </button>

      {onTestFinale && (
        <button
          type="button"
          onClick={onTestFinale}
          className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#f5d076]/45 bg-[#f5d076]/16 px-3 py-1 text-[#fef3c7] transition hover:bg-[#f5d076]/28 active:scale-95"
          aria-label="Preview the 10-second midnight countdown and firework finale"
        >
          <Sparkles className="h-3 w-3 text-[#fde68a]" />
          Test 10s
        </button>
      )}

      <button
        type="button"
        onClick={onReset}
        title="Reset demo lanterns"
        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-[#a6abcf] transition hover:bg-[#a855f7]/25 hover:text-white active:scale-95"
        aria-label="Reset demo sky"
      >
        <RotateCcw className="h-3 w-3" />
      </button>
    </div>
  );
}
