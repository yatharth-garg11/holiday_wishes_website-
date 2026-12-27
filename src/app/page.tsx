"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { ArrowRight, KeyRound, Lock, Share2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { EnterSkyCodeModal } from "@/components/EnterSkyCodeModal";
import { FireworkCanvas } from "@/components/FireworkCanvas";
import { FloatingLanterns } from "@/components/FloatingLanterns";
import { HomeFestiveBackdrop } from "@/components/HomeFestiveBackdrop";
import { SnowfallOverlay } from "@/components/SnowfallOverlay";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { DEMO_SKY_CODE } from "@/lib/mockData";

const STEPS = [
  {
    icon: Share2,
    title: "Create & share your code",
    description:
      "Sign in with Google or email and password, name your sky, and share your 4-digit code over WhatsApp or text.",
    accent: "from-[#a855f7]/25 to-[#6366f1]/15",
    iconColor: "text-[#c084fc]",
    borderHover: "hover:border-[#a855f7]/55",
  },
  {
    icon: Lock,
    title: "Friends launch sealed wishes",
    description:
      "No sign-up needed. They enter your 4-digit code, pick a lantern, and seal a wish.",
    accent: "from-[#6366f1]/25 to-[#38bdf8]/15",
    iconColor: "text-[#7dd3fc]",
    borderHover: "hover:border-[#38bdf8]/55",
  },
  {
    icon: Sparkles,
    title: "Burst them open at midnight",
    description:
      "Every message stays server-locked until January 1, 2027, at 12:00 AM IST (UTC+5:30).",
    accent: "from-[#38bdf8]/25 to-[#a855f7]/20",
    iconColor: "text-[#e0f2fe]",
    borderHover: "hover:border-[#00d4ff]/55",
  },
];

export default function HomePage() {
  const configured = isFirebaseConfigured();
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [authReady, setAuthReady] = useState(!configured);

  useEffect(() => {
    if (!configured) return;
    const services = getFirebaseServices();
    if (!services) {
      const id = window.setTimeout(() => setAuthReady(true), 0);
      return () => window.clearTimeout(id);
    }
    const unsub = onAuthStateChanged(services.auth, (user) => {
      setIsSignedIn(Boolean(user));
      setAuthReady(true);
    });
    return unsub;
  }, [configured]);

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-clip">
      <HomeFestiveBackdrop />

      {/* Gentle winter snowfall */}
      <SnowfallOverlay />

      {/* 1-2 slowly rising sky lanterns on each side */}
      <FloatingLanterns />

      {/* Subtle ambient firework bursts blending with the illustrated night sky */}
      <div className="bg-layer-fixed z-10 opacity-45">
        <FireworkCanvas ambient />
      </div>

      {/* Header */}
      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between px-5 pb-3 sm:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-full py-1 pr-2 transition hover:opacity-95"
        >
          <BrandLogo className="h-9 w-9 transition-transform duration-300 group-hover:scale-105 sm:h-10 sm:w-10" />
          <span className="font-display text-lg font-semibold tracking-tight text-[#f4f2ff] drop-shadow-[0_2px_10px_rgba(3,8,24,0.8)] sm:text-xl">
            Midnight Wishes
          </span>
        </Link>

        <nav className="flex items-center gap-3 sm:gap-4" aria-label="Primary">
          <Link
            href="/s/demo-aurora-2027"
            className="hidden rounded-full px-3.5 py-1.5 text-sm font-medium text-[#e0e6fa] drop-shadow-[0_1px_6px_rgba(3,8,24,0.85)] transition hover:text-[#7dd3fc] sm:inline-flex"
          >
            Live Demo
          </Link>
          {!authReady ? (
            <span
              aria-hidden="true"
              className="inline-flex h-[38px] w-[108px] animate-pulse rounded-full border border-white/10 bg-[#0d0a26]/65 sm:w-[126px]"
            />
          ) : (
            <Link
              href="/dashboard"
              className="btn-ghost-glow inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-[#f1eeff] sm:px-5 sm:py-2"
            >
              {isSignedIn ? "My Dashboard" : "Sign in"}
            </Link>
          )}
        </nav>
      </header>

      {/* Hero */}
      <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pb-12 pt-8 text-center sm:px-8 sm:pt-14 lg:pt-16">
        <div
          className="animate-fade-up flex flex-col items-center gap-2.5"
          style={{ "--fade-delay": "0ms" } as React.CSSProperties}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38bdf8]/35 bg-[#071333]/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#ccebff] backdrop-blur-md sm:text-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#fde68a]" />
            Farewell 2026 · Welcome 2027
          </span>

          <div
            className="glass-panel animate-glow-pulse flex items-center gap-3 rounded-2xl border-[#fde68a]/30 px-5 py-2.5 sm:gap-5 sm:px-7 sm:py-3"
            aria-label="Transitioning from 2026 into 2027"
          >
            <div className="flex flex-col items-center">
              <span className="font-display text-2xl font-semibold tracking-wider text-[#94a3b8] line-through decoration-[#38bdf8]/55 decoration-2 opacity-75 sm:text-3xl lg:text-4xl">
                2026
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2" aria-hidden="true">
              <div className="relative h-[3px] w-10 overflow-hidden rounded-full bg-gradient-to-r from-[#64748b]/40 via-[#38bdf8]/75 to-[#fde68a] sm:w-16">
                <span className="animate-travel-spark absolute inset-y-0 left-0 w-5 rounded-full bg-gradient-to-r from-transparent via-white to-[#fde68a] shadow-[0_0_10px_#fde68a]" />
              </div>
              <ArrowRight className="animate-arrow-slide h-4 w-4 text-[#fde68a] drop-shadow-[0_0_8px_rgba(253,230,138,0.85)] sm:h-5 sm:w-5" />
            </div>

            <div className="relative flex flex-col items-center">
              <span className="year-2027-text font-display text-3xl font-bold tracking-wider sm:text-4xl lg:text-5xl">
                2027
              </span>
              <Sparkles
                aria-hidden="true"
                className="animate-twinkle absolute -right-3 -top-1.5 h-3.5 w-3.5 text-[#fde68a]"
              />
            </div>
          </div>
        </div>

        <h1
          className="animate-fade-up mt-6 max-w-3xl font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#f8f6ff] drop-shadow-[0_6px_30px_rgba(3,9,28,0.85)] sm:text-6xl lg:text-7xl"
          style={{ "--fade-delay": "80ms" } as React.CSSProperties}
        >
          Fill your sky with{" "}
          <span className="electric-shimmer-text">midnight wishes</span>
        </h1>

        <p
          className="animate-fade-up mt-5 max-w-xl text-sm leading-relaxed text-[#cfd7f0] drop-shadow-[0_2px_16px_rgba(3,9,28,0.85)] sm:text-base lg:text-lg"
          style={{ "--fade-delay": "160ms" } as React.CSSProperties}
        >
          Invite the people you love to enter your 4-digit sky code and launch
          private firework wishes. Every rocket stays sealed until the clock
          strikes twelve.
        </p>

        {/* Primary CTAs */}
        <div
          className="animate-fade-up mt-8 flex w-full max-w-sm flex-col gap-3 sm:max-w-lg sm:flex-row sm:justify-center sm:gap-4 lg:max-w-xl"
          style={{ "--fade-delay": "240ms" } as React.CSSProperties}
        >
          <Link
            href="/dashboard"
            className="btn-electric group inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-[15px] font-bold tracking-wide sm:py-4 sm:text-base lg:px-8 lg:py-[18px] lg:text-[17px]"
          >
            Create Your Sky
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 lg:h-[18px] lg:w-[18px]" />
          </Link>
          <button
            type="button"
            onClick={() => setCodeModalOpen(true)}
            className="btn-ghost-glow inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-[15px] font-semibold sm:py-4 sm:text-base lg:px-8 lg:py-[18px] lg:text-[17px]"
          >
            <KeyRound className="h-4 w-4 text-[#38bdf8] lg:h-[18px] lg:w-[18px]" />
            Enter a Sky Code
          </button>
        </div>

        {/* Creator credit & New Year wish right below the buttons */}
        <div
          className="animate-fade-up mt-4 space-y-1 text-center drop-shadow-[0_2px_10px_rgba(3,8,24,0.92)]"
          style={{ "--fade-delay": "285ms" } as React.CSSProperties}
        >
          <p className="text-sm font-medium tracking-wide text-[#f1f4ff] sm:text-[15px] lg:text-base">
            Made with <span aria-label="love">❤️</span> by{" "}
            <span className="font-semibold text-[#fde68a]">Yatharth Garg</span>
          </p>
          <p className="text-[13px] font-medium tracking-wide text-[#c8eaff] sm:text-sm lg:text-[15px]">
            Wishing you a Happy New year
          </p>
        </div>

        {/* Subtle quick demo link */}
        <div
          className="animate-fade-up mt-3.5"
          style={{ "--fade-delay": "320ms" } as React.CSSProperties}
        >
          <Link
            href="/s/demo-aurora-2027"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#06112d]/65 px-3.5 py-1.5 text-[13px] text-[#d5def5] backdrop-blur-sm transition hover:text-[#7dd3fc] sm:text-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#fde68a]" />
            <span>
              Or try the live demo sky (code{" "}
              <span className="font-mono font-semibold tracking-wider text-[#fde68a]">
                {DEMO_SKY_CODE}
              </span>
              )
            </span>
          </Link>
        </div>

        {/* 3-Step Feature Cards */}
        <section
          className="animate-fade-up mt-16 grid w-full grid-cols-1 gap-4 text-left sm:mt-24 sm:grid-cols-3 lg:gap-5"
          style={{ "--fade-delay": "380ms" } as React.CSSProperties}
          aria-label="How Midnight Wishes works"
        >
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className={`glass-panel glass-card-interactive rounded-2xl p-6 sm:p-6 ${step.borderHover}`}
              >
                <div className="relative flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border border-[#a855f7]/35 bg-gradient-to-br ${step.accent} ${step.iconColor} shadow-[0_0_18px_rgba(124,58,237,0.22)]`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-display text-sm font-semibold tracking-wider text-[#9dd8fb]">
                    0{i + 1}
                  </span>
                </div>
                <h2 className="relative mt-4 font-display text-[20px] font-semibold leading-snug text-[#f6f4ff] sm:text-[21px]">
                  {step.title}
                </h2>
                <p className="relative mt-2 text-[15px] leading-relaxed text-[#c9d1ec]">
                  {step.description}
                </p>
              </div>
            );
          })}
        </section>
      </main>

      {/* Transparent gradient footer */}
      <footer className="safe-pb relative z-20 bg-gradient-to-t from-[#03081a]/90 via-[#03081a]/55 to-transparent px-5 pt-10 text-center">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[#a855f7]/24 bg-[#071029]/72 px-6 py-4.5 text-center backdrop-blur-sm">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8fd8fc] sm:text-[13px]">
              Privacy Policy
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#d2daef] sm:text-[15px]">
              Your wishes are personal and should remain that way. Wishes are stored
              separately from public lanterns and always protected by server-side
              Firestore security rules, so only the sky owner can open them at
              midnight.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[13px] text-[#c8d2ec] sm:text-sm">
            <span>Server-sealed with Firestore security rules</span>
            <span className="text-[#fde68a]/60">·</span>
            <Link
              href="/privacy"
              className="font-medium underline-offset-2 transition hover:text-[#7dd3fc] hover:underline"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>

      <EnterSkyCodeModal
        open={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
      />
    </div>
  );
}
