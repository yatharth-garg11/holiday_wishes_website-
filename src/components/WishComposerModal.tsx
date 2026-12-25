"use client";

import React, { useEffect, useRef, useState } from "react";
import { Lock, Send, Sparkles, X } from "lucide-react";
import {
  COLOR_MAP,
  FIREWORK_COLORS,
  FIREWORK_SHAPES,
  MAX_NICKNAME_LENGTH,
  MAX_WISH_LENGTH,
} from "@/lib/constants";
import { getClientCooldownRemainingMs, recordClientPostTimestamp } from "@/lib/rateLimit";
import { formatUnlockDateLabel } from "@/lib/time";
import type { CreateWishInput, FireworkColor, FireworkShape, Sky } from "@/lib/types";
import { createWishSchema } from "@/lib/validation";
import { FireworkCanvas, type FireworkCanvasHandle } from "./FireworkCanvas";
import { RocketGlyph, ShapeIcon } from "./RocketArtwork";

interface WishComposerModalProps {
  open: boolean;
  sky: Sky;
  onClose: () => void;
  onSubmitWish: (input: CreateWishInput) => Promise<void>;
}

export function WishComposerModal({
  open,
  sky,
  onClose,
  onSubmitWish,
}: WishComposerModalProps) {
  const [color, setColor] = useState<FireworkColor>("gold");
  const [shape, setShape] = useState<FireworkShape>("chrysanthemum");
  const [nickname, setNickname] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const previewRef = useRef<FireworkCanvasHandle | null>(null);

  useEffect(() => {
    if (!open) return;
    const tick = () => {
      const rem = getClientCooldownRemainingMs(sky.id);
      setCooldownSec(Math.ceil(rem / 1000));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [open, sky.id]);

  // Trigger a satisfying live mini firework burst whenever color or shape changes.
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      previewRef.current?.clear();
      previewRef.current?.launchBurst({ x: 0.68, y: 0.52, color, shape, scale: 0.72 });
    }, 60);
    return () => window.clearTimeout(id);
  }, [open, color, shape]);

  // Lock background scroll while open & support Escape key.
  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const palette = COLOR_MAP[color];
  const remainingChars = MAX_WISH_LENGTH - message.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cooldownSec > 0) {
      setError(`Give the sky a moment — you can send another rocket in ${cooldownSec}s.`);
      return;
    }

    const parsed = createWishSchema.safeParse({
      skyId: sky.id,
      nickname,
      message,
      color,
      shape,
      website,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your wish and try again.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitWish({
        skyId: sky.id,
        nickname: parsed.data.nickname,
        message: parsed.data.message,
        color: parsed.data.color as FireworkColor,
        shape: parsed.data.shape as FireworkShape,
        website: parsed.data.website,
      });
      recordClientPostTimestamp(sky.id);
      setNickname("");
      setMessage("");
      setWebsite("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not launch your wish. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#02040a]/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-sheet-up glass-panel safe-pb flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-b-0 sm:rounded-3xl sm:border-b">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f5d076]/15 px-5 py-3.5">
          <div>
            <h2 id="composer-title" className="font-display text-lg font-semibold text-[#fbe9b3]">
              Send a Firework Wish
            </h2>
            <p className="text-[11px] text-[#9eb0d1]">For {sky.name} · No account needed</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#c8d4ec] transition hover:bg-white/10 hover:text-white"
            aria-label="Close composer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Live Firework Preview Stage */}
          <div className="relative h-28 overflow-hidden rounded-2xl border border-[#f5d076]/20 bg-gradient-to-b from-[#060b1f] via-[#0d173b] to-[#1a1f3d]">
            <FireworkCanvas ref={previewRef} className="absolute inset-0" />
            <div className="relative z-10 flex h-full items-center gap-4 px-4">
              <div className="flex flex-col items-center">
                <RocketGlyph
                  color={color}
                  shape={shape}
                  lit={false}
                  readyToBurst={true}
                  className="h-16 w-11"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f5d076]/85">
                  Preview
                </p>
                <p className="truncate font-display text-base font-semibold text-[#fff4d2]">
                  {palette.label}
                </p>
                <p className="text-xs text-[#b7c6e4]">
                  {FIREWORK_SHAPES.find((s) => s.id === shape)?.label} burst
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                previewRef.current?.launchBurst({ x: 0.68, y: 0.5, color, shape, scale: 0.72 })
              }
              className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#080f27]/75 px-2.5 py-1 text-[10px] font-semibold text-[#f8e7b2] backdrop-blur hover:bg-[#142252]"
            >
              <Sparkles className="h-3 w-3" />
              Replay
            </button>
          </div>

          {/* Color picker */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#b7c6e4]">
              Firework Color
            </label>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {FIREWORK_COLORS.map((c) => {
                const selected = c.id === color;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    aria-label={c.label}
                    aria-pressed={selected}
                    className={`flex h-10 items-center justify-center rounded-xl border transition active:scale-95 ${
                      selected
                        ? "border-[#fff2c2] bg-white/12 shadow-[0_0_16px_rgba(245,208,118,0.35)]"
                        : "border-white/10 bg-white/5 hover:border-white/25"
                    }`}
                  >
                    <span
                      className="h-5 w-5 rounded-full shadow-inner"
                      style={{
                        background: `radial-gradient(circle at 35% 35%, ${c.secondary}, ${c.primary})`,
                        boxShadow: selected ? `0 0 12px ${c.glow}` : undefined,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shape picker */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#b7c6e4]">
              Burst Shape
            </label>
            <div className="grid grid-cols-3 gap-2">
              {FIREWORK_SHAPES.map((s) => {
                const selected = s.id === shape;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setShape(s.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-center transition active:scale-95 ${
                      selected
                        ? "border-[#f5d076]/75 bg-[#f5d076]/14 text-[#fff3c4]"
                        : "border-white/10 bg-white/4 text-[#b7c6e4] hover:border-white/25"
                    }`}
                  >
                    <ShapeIcon
                      shape={s.id}
                      color={selected ? palette.primary : "#9eb0d1"}
                      accent={selected ? palette.secondary : "#e2e8f0"}
                      className="h-6 w-6"
                    />
                    <span className="text-[11px] font-semibold leading-tight">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nickname */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="wish-nickname"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-[#b7c6e4]"
              >
                Your Nickname
              </label>
              <span className="text-[11px] text-[#8fa1c4]">
                {nickname.length}/{MAX_NICKNAME_LENGTH}
              </span>
            </div>
            <input
              id="wish-nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, MAX_NICKNAME_LENGTH))}
              maxLength={MAX_NICKNAME_LENGTH}
              placeholder="e.g. Aarav, Mom, Rooftop Crew"
              required
              autoComplete="nickname"
              className="w-full rounded-xl border border-white/15 bg-[#060b1f]/80 px-3.5 py-2.5 text-sm text-[#f8f5ee] placeholder-[#6e80a3] outline-none transition focus:border-[#f5d076]/65 focus:ring-2 focus:ring-[#f5d076]/20"
            />
          </div>

          {/* Wish message */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="wish-message"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-[#b7c6e4]"
              >
                Private New Year Wish
              </label>
              <span
                className={`text-[11px] tabular-nums ${
                  remainingChars < 40 ? "text-amber-300" : "text-[#8fa1c4]"
                }`}
              >
                {remainingChars} left
              </span>
            </div>
            <textarea
              id="wish-message"
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, MAX_WISH_LENGTH))}
              maxLength={MAX_WISH_LENGTH}
              rows={4}
              placeholder="Write a warm wish for 2027… Only the sky owner can burst and read this at midnight."
              required
              className="w-full resize-none rounded-xl border border-white/15 bg-[#060b1f]/80 px-3.5 py-2.5 text-sm leading-relaxed text-[#f8f5ee] placeholder-[#6e80a3] outline-none transition focus:border-[#f5d076]/65 focus:ring-2 focus:ring-[#f5d076]/20"
            />
          </div>

          {/* Hidden anti-spam honeypot field */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="wish-website">Website</label>
            <input
              id="wish-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          {/* Midnight seal reassurance */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#f5d076]/18 bg-[#f5d076]/8 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#dfd6be]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f5d076]" />
            <span>
              Your message is stored separately and sealed until{" "}
              <strong className="font-semibold text-[#fff1c2]">
                {formatUnlockDateLabel(sky.unlockAtMs, sky.timeZone)}
              </strong>
              . Nobody—not even the owner—can peek before midnight.
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs font-medium text-rose-200"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || cooldownSec > 0}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e6b94c] via-[#f8db84] to-[#e0af3c] px-5 py-3.5 text-sm font-bold text-[#090f24] shadow-[0_10px_28px_rgba(245,208,118,0.28)] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting
              ? "Launching into the sky…"
              : cooldownSec > 0
                ? `Ready in ${cooldownSec}s`
                : "Launch My Firework"}
          </button>
        </form>
      </div>
    </div>
  );
}
