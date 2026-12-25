"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Lock, Share2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CitySkyline } from "@/components/CitySkyline";
import { FireworkCanvas } from "@/components/FireworkCanvas";
import { SkyBackdrop } from "@/components/SkyBackdrop";

const STEPS = [
  {
    icon: Share2,
    title: "Create & share your sky",
    description:
      "Sign in with Google, name your sky, and send your private link over WhatsApp or text.",
  },
  {
    icon: Lock,
    title: "Friends launch sealed wishes",
    description:
      "No sign-up needed. They choose a firework color & shape, add a wish, and send it up.",
  },
  {
    icon: Sparkles,
    title: "Burst them open at midnight",
    description:
      "Every message stays server-locked until January 1 at 12:00 AM in your time zone.",
  },
];

export default function HomePage() {
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
      <SkyBackdrop festiveGlow />

      {/* Subtle ambient firework bursts behind hero */}
      <div className="pointer-events-none fixed inset-0 z-10 opacity-85">
        <FireworkCanvas ambient />
      </div>

      {/* Header */}
      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between px-5 pb-3">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <BrandLogo className="h-9 w-9" />
          <span className="font-display text-lg font-semibold tracking-tight text-[#fff4d4]">
            Midnight Wishes
          </span>
        </Link>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#f5d076]/35 bg-[#0c1638]/75 px-3.5 py-1.5 text-xs font-semibold text-[#f8e7b2] backdrop-blur-md transition hover:border-[#f5d076]/70 hover:bg-[#162558]"
        >
          Sign in
        </Link>
      </header>

      {/* Hero */}
      <main className="relative z-20 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pb-6 pt-10 text-center sm:pt-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#f5d076]/30 bg-[#0d173a]/70 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f5d076] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5" />
          New Year&apos;s Eve 2027
        </div>

        <h1 className="mt-5 max-w-xl font-display text-4xl font-semibold leading-[1.12] tracking-tight text-[#fff6dc] sm:text-6xl">
          Fill your sky with{" "}
          <span className="gold-shimmer-text">midnight wishes</span>
        </h1>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#b9c8e3] sm:text-base">
          Invite the people you love to launch private firework wishes into your
          personal New Year&apos;s Eve sky. Every rocket stays sealed until the
          clock strikes twelve.
        </p>

        {/* Primary CTAs */}
        <div className="mt-7 flex w-full max-w-sm flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e5b84b] via-[#fae092] to-[#dfa936] px-6 py-3.5 text-sm font-bold text-[#090f24] shadow-[0_12px_34px_rgba(245,208,118,0.3)] transition hover:brightness-105 active:scale-[0.98]"
          >
            Create Your Sky
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/s/demo-aurora-2027"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#f5d076]/35 bg-[#0c1638]/75 px-6 py-3.5 text-sm font-semibold text-[#fff1c2] backdrop-blur-md transition hover:border-[#f5d076]/65 hover:bg-[#142354] active:scale-[0.98]"
          >
            <Sparkles className="h-4 w-4 text-[#f5d076]" />
            Try Live Demo Sky
          </Link>
        </div>

        {/* 3-Step Feature Cards */}
        <section
          className="mt-12 grid w-full gap-3 text-left sm:mt-16 sm:grid-cols-3"
          aria-label="How Midnight Wishes works"
        >
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="glass-panel rounded-2xl p-4 shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f5d076]/30 bg-[#f5d076]/12 text-[#f5d076]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-display text-xs text-[#f5d076]/55">0{i + 1}</span>
                </div>
                <h2 className="mt-3 font-display text-base font-semibold text-[#fff3d2]">
                  {step.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#a8b8d6]">
                  {step.description}
                </p>
              </div>
            );
          })}
        </section>
      </main>

      {/* Skyline + Footer */}
      <div className="pointer-events-none relative z-10 mt-2 h-28 w-full sm:h-40">
        <CitySkyline className="h-full w-full" />
      </div>

      <footer className="safe-pb relative z-20 bg-[#050814] px-5 pt-2 text-center">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#7f91b3]">
          <span>Server-sealed with Firestore security rules</span>
          <span>·</span>
          <Link href="/privacy" className="underline-offset-2 hover:text-[#f5d076] hover:underline">
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  );
}
