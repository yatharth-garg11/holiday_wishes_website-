"use client";

import React, { useEffect, useRef, useState } from "react";
import { Lock, Send, Sparkles, X } from "lucide-react";
import {
  COLOR_MAP,
  FIREWORK_COLORS,
  FIREWORK_SHAPES,
  MAX_NICKNAME_LENGTH,
  MAX_WISH_LENGTH,
  WISHES_CLOSED_MESSAGE,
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
  /** True when the sky is unlocked (e.g. Demo After 12am toggle or clock hitting zero). */
  isClosed?: boolean;
  onClose: () => void;
  onSubmitWish: (input: CreateWishInput) => Promise<void>;
}

export function WishComposerModal({
  open,
  sky,
  isClosed = false,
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
  const [clockClosed, setClockClosed] = useState(false);
  const [serverClosed, setServerClosed] = useState(false);
  const previewRef = useRef<FireworkCanvasHandle | null>(null);

  const closed = isClosed || clockClosed || serverClosed;

  useEffect(() => {
    if (!open) return;
    const tick = () => {
      const rem = getClientCooldownRemainingMs(sky.id);
      setCooldownSec(Math.ceil(rem / 1000));
      setClockClosed(Date.now() >= sky.unlockAtMs);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [open, sky.id, sky.unlockAtMs]);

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

    if (closed || Date.now() >= sky.unlockAtMs) {
      setClockClosed(true);
      setError(WISHES_CLOSED_MESSAGE);
      return;
    }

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
      const msg = err instanceof Error ? err.message : "Could not launch your wish. Please try again.";
      if (msg.toLowerCase().includes("closed")) {
        setServerClosed(true);
      }
      setError(msg);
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
            <h2 id="composer-title" className="font-display text-xl font-semibold text-[#f4f2ff]">
              Send a Firework Wish
            </h2>
            <p className="text-[13px] text-[#b4bae0]">For {sky.name} · No account needed</p>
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
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#8fd8fc]">
                  Preview
                </p>
                <p className="truncate font-display text-lg font-semibold text-[#f8f6ff]">
                  {palette.label}
                </p>
                <p className="text-[13px] text-[#c2c7e6]">
                  {FIREWORK_SHAPES.find((s) => s.id === shape)?.label} burst
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                previewRef.current?.launchBurst({ x: 0.68, y: 0.5, color, shape, scale: 0.72 })
              }
              className="btn-ghost-glow absolute right-2.5 top-2.5 z-20 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-[#e0f2fe]"
            >
              <Sparkles className="h-3 w-3 text-[#38bdf8]" />
              Replay
            </button>
          </div>

          {/* Color picker */}
          <div>
            <label className="mb-2 block text-[15px] font-medium text-[#d4d9f2]">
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
            <label className="mb-2 block text-[15px] font-medium text-[#d4d9f2]">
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
                    <span className="text-xs font-semibold leading-tight">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nickname */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="wish-nickname"
                className="text-[15px] font-medium text-[#d4d9f2]"
              >
                Your Nickname
              </label>
              <span className="text-[13px] tabular-nums text-[#a6accf]">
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
              className="min-h-[48px] w-full rounded-xl border border-[#a855f7]/28 bg-[#060417]/85 px-4 py-2.5 text-base text-[#f4f2ff] placeholder-[#7f85ab] outline-none transition focus:border-[#38bdf8]/75 focus:ring-2 focus:ring-[#38bdf8]/20"
            />
          </div>

          {/* Wish message */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="wish-message"
                className="text-[15px] font-medium text-[#d4d9f2]"
              >
                Private New Year Wish
              </label>
              <span
                className={`text-[13px] tabular-nums ${
                  remainingChars < 40 ? "text-amber-300" : "text-[#a6accf]"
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
              className="w-full resize-none rounded-xl border border-[#a855f7]/28 bg-[#060417]/85 px-4 py-3 text-base leading-relaxed text-[#f4f2ff] placeholder-[#7f85ab] outline-none transition focus:border-[#38bdf8]/75 focus:ring-2 focus:ring-[#38bdf8]/20"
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

          {/* Midnight closure notice when midnight arrives while composer is open */}
          {closed ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#fde68a]/45 bg-[#261b0e]/75 px-4 py-3 text-[13px] leading-relaxed text-[#fef3c7]"
            >
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#fde68a]" />
              <div>
                <p className="font-semibold text-[#fef3c7]">{WISHES_CLOSED_MESSAGE}</p>
                <p className="mt-0.5 text-[#e6d6a8]">
                  Midnight has arrived, so new wishes can no longer be submitted to this sky.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#a855f7]/25 bg-[#120d36]/70 px-4 py-3 text-[13px] leading-relaxed text-[#d2d6f0]">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#c084fc]" />
              <span>
                Your message is stored separately and sealed until{" "}
                <strong className="font-semibold text-[#7dd3fc]">
                  {formatUnlockDateLabel(sky.unlockAtMs, sky.timeZone)}
                </strong>
                . Nobody—not even the owner—can peek before midnight.
              </span>
            </div>
          )}

          {error && !closed && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-sm font-medium text-rose-100"
            >
              {error}
            </p>
          )}

          {closed ? (
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost-glow flex min-h-[48px] w-full items-center justify-center rounded-2xl px-5 py-3.5 text-[15px] font-semibold text-[#fef3c7]"
            >
              Close &amp; View Sky
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting || cooldownSec > 0}
              className="btn-electric flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-[15px] font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? "Launching into the sky…"
                : cooldownSec > 0
                  ? `Ready in ${cooldownSec}s`
                  : "Launch My Firework"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
