"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, KeyRound, Lock, Share2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { EnterSkyCodeModal } from "@/components/EnterSkyCodeModal";
import { FireworkCanvas } from "@/components/FireworkCanvas";
import { HomeFestiveBackdrop } from "@/components/HomeFestiveBackdrop";
import { SnowfallOverlay } from "@/components/SnowfallOverlay";
import { DEMO_SKY_CODE } from "@/lib/mockData";

const STEPS = [
  {
    icon: Share2,
    title: "Create & share your code",
    description:
      "Sign in with Google, name your sky, and share your 4-digit code over WhatsApp or text.",
    accent: "from-[#a855f7]/25 to-[#6366f1]/15",
    iconColor: "text-[#c084fc]",
    borderHover: "hover:border-[#a855f7]/55",
  },
  {
    icon: Lock,
    title: "Friends launch sealed wishes",
    description:
      "No sign-up needed. They enter your 4-digit code, pick a firework, and seal a wish.",
    accent: "from-[#6366f1]/25 to-[#38bdf8]/15",
    iconColor: "text-[#7dd3fc]",
    borderHover: "hover:border-[#38bdf8]/55",
  },
  {
    icon: Sparkles,
    title: "Burst them open at midnight",
    description:
      "Every message stays server-locked until January 1 at 12:00 AM in your time zone.",
    accent: "from-[#38bdf8]/25 to-[#a855f7]/20",
    iconColor: "text-[#e0f2fe]",
    borderHover: "hover:border-[#00d4ff]/55",
  },
];

export default function HomePage() {
  const [codeModalOpen, setCodeModalOpen] = useState(false);

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
      <HomeFestiveBackdrop />

      {/* Gentle winter snowfall */}
      <SnowfallOverlay />

      {/* Subtle ambient firework bursts blending with the illustrated night sky */}
      <div className="pointer-events-none fixed inset-0 z-10 opacity-55">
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

        <nav className="flex items-center gap-2.5 sm:gap-3" aria-label="Primary">
          <Link
            href="/s/demo-aurora-2027"
            className="hidden rounded-full px-3.5 py-1.5 text-xs font-medium text-[#d6ddf5] drop-shadow-[0_1px_6px_rgba(3,8,24,0.8)] transition hover:text-[#7dd3fc] sm:inline-flex"
          >
            Live Demo
          </Link>
          <Link
            href="/dashboard"
            className="btn-ghost-glow inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-[#e9e4ff] sm:px-5 sm:py-2"
          >
            Sign in
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pb-12 pt-8 text-center sm:px-8 sm:pt-14 lg:pt-16">
        <div
          className="animate-fade-up animate-glow-pulse inline-flex items-center gap-2 rounded-full border border-[#fde68a]/35 bg-[#071333]/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e0f2fe] backdrop-blur-md"
          style={{ "--fade-delay": "0ms" } as React.CSSProperties}
        >
          <span className="text-[#9fb0d1]">2026</span>
          <span aria-hidden="true" className="text-[#fde68a]">→</span>
          <span className="font-bold text-[#fde68a]">2027</span>
          <span aria-hidden="true" className="text-[#38bdf8]/60">·</span>
          <Sparkles className="h-3.5 w-3.5 text-[#c084fc]" />
          New Year&apos;s Eve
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
          className="animate-fade-up mt-8 flex w-full max-w-sm flex-col gap-3 sm:max-w-lg sm:flex-row sm:justify-center sm:gap-4"
          style={{ "--fade-delay": "240ms" } as React.CSSProperties}
        >
          <Link
            href="/dashboard"
            className="btn-electric group inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-bold tracking-wide sm:py-4 sm:text-[15px]"
          >
            Create Your Sky
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <button
            type="button"
            onClick={() => setCodeModalOpen(true)}
            className="btn-ghost-glow inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-semibold sm:py-4 sm:text-[15px]"
          >
            <KeyRound className="h-4 w-4 text-[#38bdf8]" />
            Enter a Sky Code
          </button>
        </div>

        {/* Subtle quick demo link */}
        <div
          className="animate-fade-up mt-4"
          style={{ "--fade-delay": "300ms" } as React.CSSProperties}
        >
          <Link
            href="/s/demo-aurora-2027"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#06112d]/55 px-3 py-1 text-xs text-[#c7d2f0] backdrop-blur-sm transition hover:text-[#7dd3fc]"
          >
            <Sparkles className="h-3 w-3 text-[#fde68a]" />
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
          style={{ "--fade-delay": "360ms" } as React.CSSProperties}
          aria-label="How Midnight Wishes works"
        >
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className={`glass-panel glass-card-interactive rounded-2xl p-5 sm:p-6 ${step.borderHover}`}
              >
                <div className="relative flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border border-[#a855f7]/35 bg-gradient-to-br ${step.accent} ${step.iconColor} shadow-[0_0_18px_rgba(124,58,237,0.22)]`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="font-display text-xs font-semibold tracking-wider text-[#7dd3fc]/75">
                    0{i + 1}
                  </span>
                </div>
                <h2 className="relative mt-4 font-display text-lg font-semibold text-[#f4f2ff]">
                  {step.title}
                </h2>
                <p className="relative mt-1.5 text-xs leading-relaxed text-[#b2b9d8] sm:text-[13px]">
                  {step.description}
                </p>
              </div>
            );
          })}
        </section>
      </main>

      {/* Transparent gradient footer so the glowing skyline & water shine right behind it */}
      <footer className="safe-pb relative z-20 bg-gradient-to-t from-[#03081a]/90 via-[#03081a]/55 to-transparent px-5 pt-10 text-center">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#b4c0e0]">
          <span>Server-sealed with Firestore security rules</span>
          <span className="text-[#fde68a]/50">·</span>
          <Link
            href="/privacy"
            className="underline-offset-2 transition hover:text-[#7dd3fc] hover:underline"
          >
            Privacy Policy
          </Link>
        </div>
      </footer>

      <EnterSkyCodeModal
        open={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
      />
    </div>
  );
}
