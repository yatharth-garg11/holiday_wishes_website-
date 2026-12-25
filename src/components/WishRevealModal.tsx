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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040a]/72 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reveal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-sheet-up glass-panel relative w-full max-w-sm overflow-hidden rounded-3xl p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
        style={{
          boxShadow: `0 24px 64px rgba(0,0,0,0.65), 0 0 40px ${palette.glow.replace(/[\d.]+\)$/, "0.2)")}`,
        }}
      >
        {/* Top ambient tint */}
        <div
          className="pointer-events-none absolute -top-20 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full blur-3xl opacity-35"
          style={{ backgroundColor: palette.primary }}
        />

        <button
          type="button"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[#b8c6e0] transition hover:bg-white/12 hover:text-white"
          aria-label="Close wish"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Emblem & sender */}
        <div className="relative flex flex-col items-center text-center">
          <div
            className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-[#080e24]/80"
            style={{ boxShadow: `0 0 26px ${palette.glow}` }}
          >
            <ShapeIcon
              shape={rocket.shape}
              color={palette.primary}
              accent={palette.secondary}
              className="h-10 w-10"
            />
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f5d076]">
            {palette.label} · {shapeLabel}
          </p>
          <h3 id="reveal-title" className="mt-1 font-display text-2xl font-semibold text-[#fff5d6]">
            From {rocket.nickname}
          </h3>
          <p className="mt-0.5 text-[11px] text-[#94a6c8]">
            Sent {formatRelativeTime(rocket.createdAtMs)}
          </p>
        </div>

        {/* Wish content */}
        <div className="relative mt-5 rounded-2xl border border-[#f5d076]/22 bg-[#060b1d]/75 p-4">
          {loading ? (
            <div className="flex flex-col items-center gap-2 py-6 text-xs text-[#b7c6e4]">
              <Sparkles className="h-5 w-5 animate-pulse text-[#f5d076]" />
              <span>Unsealing midnight wish…</span>
            </div>
          ) : error ? (
            <p className="py-4 text-center text-sm text-rose-200">{error}</p>
          ) : (
            <p className="whitespace-pre-wrap break-words font-display text-[17px] leading-relaxed text-[#f8f5ee]">
              &ldquo;{wish?.message}&rdquo;
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="relative mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onReplayBurst(rocket)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#f5d076]/35 bg-[#f5d076]/14 px-4 py-2.5 text-xs font-semibold text-[#fff1c2] transition hover:bg-[#f5d076]/22 active:scale-[0.98]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#f5d076]" />
            Burst Firework Again
          </button>

          {isOwner && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onReport(rocket)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
              >
                <Flag className="h-3.5 w-3.5" />
                {rocket.reported ? "Reported" : "Report"}
              </button>
              <button
                type="button"
                onClick={() => onDelete(rocket)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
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
