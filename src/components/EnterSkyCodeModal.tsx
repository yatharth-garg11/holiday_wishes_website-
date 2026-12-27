"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Sparkles, X } from "lucide-react";
import { DEMO_SKY_CODE } from "@/lib/mockData";
import { resolveSkyIdByCode } from "@/lib/repository";

interface EnterSkyCodeModalProps {
  open: boolean;
  onClose: () => void;
}

export function EnterSkyCodeModal({ open, onClose }: EnterSkyCodeModalProps) {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(["", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !checking) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, checking]);

  if (!open) return null;

  const fullCode = digits.join("");
  const isComplete = fullCode.length === 4 && /^\d{4}$/.test(fullCode);

  const lookupAndNavigate = async (codeToTry: string) => {
    if (checking) return;
    setError(null);
    if (!/^\d{4}$/.test(codeToTry)) {
      setError("Please enter all 4 digits of your friend's sky code.");
      return;
    }

    setChecking(true);
    try {
      const skyId = await resolveSkyIdByCode(codeToTry);
      if (!skyId) {
        setError(`No sky found for code ${codeToTry}. Double-check with your friend!`);
        setChecking(false);
        return;
      }
      onClose();
      router.push(`/s/${skyId}`);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Could not look up that code right now. Please try again."
      );
      setChecking(false);
    }
  };

  const handleChange = (index: number, raw: string) => {
    setError(null);
    const onlyDigits = raw.replace(/\D/g, "");
    if (!onlyDigits) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    // Handle multi-digit typing / mobile autofill gracefully
    if (onlyDigits.length > 1) {
      const next = ["", "", "", ""];
      const chars = onlyDigits.slice(0, 4).split("");
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(3, chars.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = onlyDigits;
      return next;
    });

    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 3) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!text) return;
    e.preventDefault();
    setError(null);
    const next = ["", "", "", ""];
    text.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    inputRefs.current[Math.min(3, text.length - 1)]?.focus();
  };

  const fillDemoCode = () => {
    setError(null);
    setDigits(DEMO_SKY_CODE.split(""));
    inputRefs.current[3]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await lookupAndNavigate(fullCode);
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-[#02010a]/80 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="enter-code-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !checking) onClose();
      }}
    >
      <div className="animate-sheet-up glass-panel safe-pb relative max-h-[92dvh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-t-3xl border-[#a855f7]/35 border-b-0 p-6 sm:rounded-3xl sm:border-b sm:p-7">
        {/* Lightweight zero-blur radial top ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full opacity-45"
          style={{
            background: "radial-gradient(ellipse, rgba(56,189,248,0.48), rgba(168,85,247,0.32) 45%, transparent 72%)",
          }}
        />

        {/* Close button in normal flex flow so nothing can ever overlap it */}
        <div className="relative z-20 -mb-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={checking}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#a855f7]/40 bg-[#171142] text-[#f4f2ff] transition hover:border-[#38bdf8]/80 hover:bg-[#231963] active:scale-95"
            aria-label="Close code dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="animate-glow-pulse flex h-12 w-12 items-center justify-center rounded-2xl border border-[#a855f7]/45 bg-gradient-to-br from-[#a855f7]/25 to-[#38bdf8]/20 text-[#bae6fd]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h2
            id="enter-code-title"
            className="mt-4 font-display text-[26px] font-semibold text-[#f8f6ff] sm:text-[28px]"
          >
            Enter a Sky Code
          </h2>
          <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-[#b8bee0]">
            Type the 4-digit code your friend shared to launch a sealed firework wish.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 mt-6 space-y-5">
          <div className="flex items-center justify-center gap-3 sm:gap-3.5">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                aria-label={`Digit ${index + 1} of 4`}
                className={`h-16 w-14 rounded-2xl border bg-[#060417]/90 text-center font-display text-3xl font-semibold tabular-nums text-[#f8f6ff] outline-none transition duration-200 sm:h-[72px] sm:w-16 sm:text-4xl ${
                  digit
                    ? "border-[#38bdf8]/70 shadow-[0_0_20px_rgba(56,189,248,0.28)]"
                    : "border-[#a855f7]/30"
                } focus:border-[#00d4ff] focus:ring-2 focus:ring-[#38bdf8]/35 focus:shadow-[0_0_26px_rgba(56,189,248,0.4)]`}
              />
            ))}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-center text-sm font-medium text-rose-100"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!isComplete || checking}
            className="btn-electric flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-bold tracking-wide disabled:cursor-not-allowed disabled:opacity-50"
          >
            {checking ? (
              <>
                <Sparkles className="h-4 w-4 animate-pulse" />
                Opening Sky…
              </>
            ) : (
              <>
                Enter Sky
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={fillDemoCode}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#a855f7]/30 bg-[#120d36]/75 px-3.5 py-1.5 text-[13px] font-medium text-[#d0d5f0] transition hover:border-[#38bdf8]/50 hover:text-[#e0f2fe]"
            >
              <Sparkles className="h-3 w-3 text-[#c084fc]" />
              Try demo code{" "}
              <span className="font-mono font-bold tracking-widest text-[#7dd3fc]">
                {DEMO_SKY_CODE}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
