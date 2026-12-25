"use client";

import React from "react";
import { Clock, Eye, RotateCcw, Sparkles, UserCheck } from "lucide-react";

interface DemoToolbarProps {
  demoRole: "visitor" | "owner";
  demoMidnight: boolean;
  onToggleRole: (role: "visitor" | "owner") => void;
  onToggleMidnight: (midnight: boolean) => void;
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
  onReset,
}: DemoToolbarProps) {
  return (
    <div className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#f5d076]/28 bg-[#080f27]/85 px-2 py-1 text-[10px] font-semibold text-[#dbe4f5] shadow-lg backdrop-blur-md">
      <span className="px-1.5 uppercase tracking-[0.14em] text-[#f5d076]">Demo</span>

      <button
        type="button"
        onClick={() => onToggleRole(demoRole === "owner" ? "visitor" : "owner")}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
          demoRole === "owner"
            ? "bg-[#f5d076]/20 text-[#fff1c2]"
            : "bg-white/8 text-[#c9d6ef]"
        }`}
        aria-label="Toggle between visitor and owner view"
      >
        {demoRole === "owner" ? (
          <>
            <UserCheck className="h-3 w-3 text-[#f5d076]" />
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
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
          demoMidnight
            ? "bg-emerald-500/25 text-emerald-100"
            : "bg-white/8 text-[#c9d6ef]"
        }`}
        aria-label="Toggle between before midnight and at midnight"
      >
        {demoMidnight ? (
          <>
            <Sparkles className="h-3 w-3 text-emerald-300" />
            Midnight
          </>
        ) : (
          <>
            <Clock className="h-3 w-3" />
            Before 12am
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onReset}
        title="Reset demo rockets"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/6 text-[#9eb0d1] transition hover:bg-white/14 hover:text-white"
        aria-label="Reset demo sky"
      >
        <RotateCcw className="h-3 w-3" />
      </button>
    </div>
  );
}
