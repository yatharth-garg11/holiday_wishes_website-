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
  const [color, setColor] = useState<FireworkColor>("violet");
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
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-[#02010a]/80 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-sheet-up glass-panel safe-pb flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-[#a855f7]/35 border-b-0 sm:rounded-3xl sm:border-b">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#a855f7]/20 px-5 py-3.5 sm:px-6">
          <div>
            <h2 id="composer-title" className="font-display text-lg font-semibold text-[#f4f2ff]">
              Send a Firework Wish
            </h2>
            <p className="text-[11px] text-[#9ea3c9]">For {sky.name} · No account needed</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#a855f7]/35 bg-[#120d36]/85 text-[#dce0f5] transition hover:border-[#38bdf8]/70 hover:bg-[#1f1754] hover:text-white active:scale-95"
            aria-label="Close composer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {/* Live Firework Preview Stage */}
          <div className="relative h-28 overflow-hidden rounded-2xl border border-[#a855f7]/30 bg-gradient-to-b from-[#060419] via-[#110c38] to-[#0f1f4a] shadow-[inset_0_0_28px_rgba(124,58,237,0.18)]">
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
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7dd3fc]">
                  Preview
                </p>
                <p className="truncate font-display text-base font-semibold text-[#f8f6ff]">
                  {palette.label}
                </p>
                <p className="text-xs text-[#b4b9db]">
                  {FIREWORK_SHAPES.find((s) => s.id === shape)?.label} burst
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                previewRef.current?.launchBurst({ x: 0.68, y: 0.5, color, shape, scale: 0.72 })
              }
              className="btn-ghost-glow absolute right-2.5 top-2.5 z-20 inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-[#e0f2fe]"
            >
              <Sparkles className="h-3 w-3 text-[#38bdf8]" />
              Replay
            </button>
          </div>

          {/* Color picker */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#b8bce0]">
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
                        ? "border-[#38bdf8] bg-[#a855f7]/20 shadow-[0_0_18px_rgba(56,189,248,0.4)]"
                        : "border-white/10 bg-white/5 hover:border-[#a855f7]/45"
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
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#b8bce0]">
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
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center transition active:scale-95 ${
                      selected
                        ? "border-[#38bdf8]/75 bg-gradient-to-b from-[#a855f7]/22 to-[#0ea5e9]/16 text-[#f0f9ff] shadow-[0_0_18px_rgba(124,58,237,0.28)]"
                        : "border-white/10 bg-white/4 text-[#b4b9db] hover:border-[#a855f7]/40 hover:bg-white/8"
                    }`}
                  >
                    <ShapeIcon
                      shape={s.id}
                      color={selected ? palette.primary : "#969bc2"}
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
                className="text-xs font-semibold uppercase tracking-[0.12em] text-[#b8bce0]"
              >
                Your Nickname
              </label>
              <span className="text-[11px] tabular-nums text-[#8a90b8]">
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
              className="w-full rounded-xl border border-[#a855f7]/25 bg-[#060417]/85 px-3.5 py-2.5 text-sm text-[#f4f2ff] placeholder-[#6c729b] outline-none transition focus:border-[#38bdf8]/75 focus:ring-2 focus:ring-[#38bdf8]/20"
            />
          </div>

          {/* Wish message */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="wish-message"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-[#b8bce0]"
              >
                Private New Year Wish
              </label>
              <span
                className={`text-[11px] tabular-nums ${
                  remainingChars < 40 ? "text-amber-300" : "text-[#8a90b8]"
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
              className="w-full resize-none rounded-xl border border-[#a855f7]/25 bg-[#060417]/85 px-3.5 py-2.5 text-sm leading-relaxed text-[#f4f2ff] placeholder-[#6c729b] outline-none transition focus:border-[#38bdf8]/75 focus:ring-2 focus:ring-[#38bdf8]/20"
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
          <div className="flex items-start gap-2.5 rounded-xl border border-[#a855f7]/25 bg-[#120d36]/65 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#c9cceb]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c084fc]" />
            <span>
              Your message is stored separately and sealed until{" "}
              <strong className="font-semibold text-[#7dd3fc]">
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
            className="btn-electric flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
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
