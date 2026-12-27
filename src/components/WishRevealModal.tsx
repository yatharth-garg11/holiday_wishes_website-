"use client";

import React, { useEffect, useState } from "react";
import { Flag, Sparkles, Trash2, X } from "lucide-react";
import { COLOR_MAP, FIREWORK_SHAPES } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/time";
import type { Rocket, Wish } from "@/lib/types";
import { ShapeIcon } from "./RocketArtwork";

interface WishRevealModalProps {
  rocket: Rocket | null;
  wish: Wish | null;
  loading?: boolean;
  error?: string | null;
  isOwner: boolean;
  onClose: () => void;
  onReplayBurst: (rocket: Rocket) => void;
  onDelete: (rocket: Rocket) => void;
  onReport: (rocket: Rocket) => void;
}

export function WishRevealModal({
  rocket,
  wish,
  loading = false,
  error = null,
  isOwner,
  onClose,
  onReplayBurst,
  onDelete,
  onReport,
}: WishRevealModalProps) {
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    if (!rocket) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [rocket, onClose]);

  if (!rocket) return null;

  const palette = COLOR_MAP[rocket.color];
  const shapeLabel = FIREWORK_SHAPES.find((s) => s.id === rocket.shape)?.label ?? "Burst";

  const handleReplay = () => {
    setBurstKey((k) => k + 1);
    onReplayBurst(rocket);
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#02010a]/72 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reveal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-sheet-up glass-panel relative max-h-[90dvh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-3xl border-[#a855f7]/35 p-6 sm:p-7"
        style={{
          boxShadow: `0 26px 70px rgba(0,0,0,0.72), 0 0 42px ${palette.glow.replace(/[\d.]+\)$/, "0.24)")}`,
        }}
      >
        {/* Lightweight zero-blur radial top ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-52 w-80 -translate-x-1/2 rounded-full opacity-45"
          style={{
            background: `radial-gradient(ellipse at center, ${palette.primary} 0%, transparent 72%)`,
          }}
        />

        {/* Close button strictly above all sibling layers with comfortable mobile touch target */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="absolute right-3.5 top-3.5 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#a855f7]/35 bg-[#120d36]/85 text-[#dce0f5] transition hover:border-[#38bdf8]/70 hover:bg-[#1f1754] hover:text-white active:scale-95"
          aria-label="Close wish"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Emblem & sender */}
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative mb-3.5 flex h-16 w-16 items-center justify-center">
            {burstKey > 0 && (
              <span
                key={burstKey}
                aria-hidden="true"
                className="animate-emblem-burst pointer-events-none absolute inset-0 rounded-full border-2"
                style={{ borderColor: palette.secondary }}
              />
            )}
            <div
              className="relative flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-[#08051e]/90"
              style={{ boxShadow: `0 0 24px ${palette.glow}` }}
            >
              <ShapeIcon
                shape={rocket.shape}
                color={palette.primary}
                accent={palette.secondary}
                className="h-10 w-10"
              />
            </div>
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7dd3fc]">
            {palette.label} · {shapeLabel}
          </p>
          <h3 id="reveal-title" className="mt-1 font-display text-2xl font-semibold text-[#f8f6ff]">
            From {rocket.nickname}
          </h3>
          <p className="mt-0.5 text-[11px] text-[#969bc2]">
            Sent {formatRelativeTime(rocket.createdAtMs)}
          </p>
        </div>

        {/* Wish content */}
        <div className="relative z-10 mt-5 rounded-2xl border border-[#a855f7]/25 bg-[#060417]/82 p-4 sm:p-5">
          {loading ? (
            <div className="flex flex-col items-center gap-2 py-6 text-xs text-[#b8bce0]">
              <Sparkles className="h-5 w-5 animate-pulse text-[#38bdf8]" />
              <span>Unsealing midnight wish…</span>
            </div>
          ) : error ? (
            <p className="py-4 text-center text-sm text-rose-200">{error}</p>
          ) : (
            <p className="whitespace-pre-wrap break-words font-display text-[17px] leading-relaxed text-[#f4f2ff] sm:text-lg">
              &ldquo;{wish?.message}&rdquo;
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="relative z-10 mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleReplay}
            className="btn-electric flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold tracking-wide sm:text-sm"
          >
            <Sparkles className="h-4 w-4" />
            Burst Firework Again
          </button>

          {isOwner && (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onReport(rocket)}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-500/12 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/22 active:scale-95"
              >
                <Flag className="h-3.5 w-3.5" />
                {rocket.reported ? "Reported" : "Report"}
              </button>
              <button
                type="button"
                onClick={() => onDelete(rocket)}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/12 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/22 active:scale-95"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
