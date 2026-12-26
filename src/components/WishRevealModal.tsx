"use client";

import React, { useEffect } from "react";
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
  useEffect(() => {
    if (!rocket) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rocket, onClose]);

  if (!rocket) return null;

  const palette = COLOR_MAP[rocket.color];
  const shapeLabel = FIREWORK_SHAPES.find((s) => s.id === rocket.shape)?.label ?? "Burst";

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#02010a]/78 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reveal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-sheet-up glass-panel relative w-full max-w-md overflow-hidden rounded-3xl border-[#a855f7]/35 p-6 sm:p-7"
        style={{
          boxShadow: `0 26px 70px rgba(0,0,0,0.72), 0 0 46px ${palette.glow.replace(/[\d.]+\)$/, "0.26)")}, 0 0 28px rgba(56,189,248,0.16)`,
        }}
      >
        {/* Top ambient glow orb */}
        <div
          className="pointer-events-none absolute -top-20 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{ backgroundColor: palette.primary }}
        />

        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#a855f7]/25 bg-white/6 text-[#b8bce0] transition hover:border-[#38bdf8]/60 hover:bg-white/12 hover:text-white"
          aria-label="Close wish"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Emblem & sender */}
        <div className="relative flex flex-col items-center text-center">
          <div
            className="mb-3.5 flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-[#08051e]/85"
            style={{ boxShadow: `0 0 28px ${palette.glow}` }}
          >
            <ShapeIcon
              shape={rocket.shape}
              color={palette.primary}
              accent={palette.secondary}
              className="h-10 w-10"
            />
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
        <div className="relative mt-5 rounded-2xl border border-[#a855f7]/25 bg-[#060417]/80 p-4 sm:p-5">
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
        <div className="relative mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onReplayBurst(rocket)}
            className="btn-electric flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold tracking-wide"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Burst Firework Again
          </button>

          {isOwner && (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onReport(rocket)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-500/12 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/22"
              >
                <Flag className="h-3.5 w-3.5" />
                {rocket.reported ? "Reported" : "Report"}
              </button>
              <button
                type="button"
                onClick={() => onDelete(rocket)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/12 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/22"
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
