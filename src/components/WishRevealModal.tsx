"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flag, Sparkles, Trash2, X } from "lucide-react";
import { COLOR_MAP, FIREWORK_SHAPES } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/time";
import type { Rocket, Wish } from "@/lib/types";
import { FireworkCanvas, type FireworkCanvasHandle } from "./FireworkCanvas";
import { ShapeIcon } from "./RocketArtwork";

interface WishRevealModalProps {
  rocket: Rocket | null;
  wish: Wish | null;
  loading?: boolean;
  error?: string | null;
  isOwner: boolean;
  onClose: () => void;
  onReplayBurst?: (rocket: Rocket) => void;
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
  const stageRef = useRef<FireworkCanvasHandle | null>(null);
  const [replayFlash, setReplayFlash] = useState(0);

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

  // Auto-burst the sender's customized firework right inside the card stage when opened.
  useEffect(() => {
    if (!rocket) return;
    const id = window.setTimeout(() => {
      stageRef.current?.clear();
      stageRef.current?.launchBurst({
        x: 0.5,
        y: 0.48,
        color: rocket.color,
        shape: rocket.shape,
        scale: 0.92,
      });
    }, 120);
    return () => window.clearTimeout(id);
  }, [rocket]);

  if (!rocket) return null;

  const palette = COLOR_MAP[rocket.color];
  const shapeLabel = FIREWORK_SHAPES.find((s) => s.id === rocket.shape)?.label ?? "Burst";

  const handleReplay = () => {
    setReplayFlash((k) => k + 1);
    const rx = 0.36 + Math.random() * 0.28;
    const ry = 0.34 + Math.random() * 0.28;
    stageRef.current?.launchBurst({
      x: rx,
      y: ry,
      color: rocket.color,
      shape: rocket.shape,
      scale: 0.96,
    });
    onReplayBurst?.(rocket);
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#02010a]/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reveal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-sheet-up glass-panel relative max-h-[90dvh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-3xl border-[#a855f7]/35 p-5 sm:p-6"
        style={{
          boxShadow: `0 26px 70px rgba(0,0,0,0.72), 0 0 38px ${palette.glow.replace(/[\d.]+\)$/, "0.22)")}`,
        }}
      >
        {/* Dedicated top header row in normal flex flow so the close X can NEVER be overlapped */}
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
              {replayFlash > 0 && (
                <span
                  key={replayFlash}
                  aria-hidden="true"
                  className="animate-emblem-burst pointer-events-none absolute inset-0 rounded-full border-2"
                  style={{ borderColor: palette.secondary }}
                />
              )}
              <div
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#08051e]/90"
                style={{ boxShadow: `0 0 14px ${palette.glow}` }}
              >
                <ShapeIcon
                  shape={rocket.shape}
                  color={palette.primary}
                  accent={palette.secondary}
                  className="h-5 w-5"
                />
              </div>
            </div>
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7dd3fc] sm:text-[11px]">
              {palette.label} · {shapeLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#a855f7]/40 bg-[#171142] text-[#f4f2ff] transition hover:border-[#38bdf8]/80 hover:bg-[#231963] active:scale-95"
            aria-label="Close wish"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dedicated Live Firework Viewing Stage inside the card — always 100% visible */}
        <div
          className="relative h-36 w-full overflow-hidden rounded-2xl border border-[#a855f7]/30 bg-[#040718] sm:h-40"
          style={{
            background:
              "linear-gradient(180deg, #030616 0%, #091334 62%, #111842 100%)",
          }}
        >
          {/* Soft color-matched ambient glow behind the burst */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              background: `radial-gradient(ellipse 60% 55% at 50% 50%, ${palette.primary} 0%, transparent 72%)`,
            }}
          />
          <FireworkCanvas ref={stageRef} className="relative z-10 h-full w-full" />
        </div>

        {/* Sender title */}
        <div className="mt-4 text-center">
          <h3 id="reveal-title" className="font-display text-2xl font-semibold text-[#f8f6ff]">
            From {rocket.nickname}
          </h3>
          <p className="mt-0.5 text-[11px] text-[#969bc2]">
            Sent {formatRelativeTime(rocket.createdAtMs)}
          </p>
        </div>

        {/* Wish content */}
        <div className="mt-4 rounded-2xl border border-[#f5d076]/28 bg-[#060417]/84 p-4 shadow-[inset_0_0_24px_rgba(245,208,118,0.06)] sm:p-5">
          {loading ? (
            <div className="flex flex-col items-center gap-2 py-5 text-xs text-[#b8bce0]">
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
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleReplay}
            className="btn-electric flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold tracking-wide"
          >
            <Sparkles className="h-4 w-4" />
            Burst Firework Again
          </button>

          {isOwner && (
            <div className="grid grid-cols-2 gap-2">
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
