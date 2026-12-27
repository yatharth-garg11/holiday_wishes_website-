import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { SkyBackdrop } from "@/components/SkyBackdrop";

export const metadata = {
  title: "Privacy Policy — Midnight Wishes",
  description: "How Midnight Wishes protects your New Year's Eve greetings and private wishes.",
};

export default function PrivacyPage() {
  return (
    <div className="relative min-h-[100dvh] overflow-x-clip">
      <SkyBackdrop />

      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between px-5 pb-3 sm:px-8">
        <Link href="/" className="group inline-flex items-center gap-2.5">
          <BrandLogo className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
          <span className="font-display text-base font-semibold text-[#f4f2ff]">
            Midnight Wishes
          </span>
        </Link>
        <Link
          href="/"
          className="btn-ghost-glow inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-[#ece8ff]"
        >
          <ArrowLeft className="h-4 w-4 text-[#7dd3fc]" />
          Home
        </Link>
      </header>

      <main className="relative z-20 mx-auto max-w-3xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10">
        <div className="animate-fade-up glass-panel rounded-3xl p-6 sm:p-9">
          <div className="flex items-center gap-2.5 text-[#7dd3fc]">
            <ShieldCheck className="h-5 w-5 text-[#c084fc]" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em] sm:text-[13px]">
              Privacy Policy
            </span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#f8f6ff] sm:text-4xl">
            Simple, honest privacy for your holiday wishes
          </h1>
          <p className="mt-2.5 text-[13px] text-[#aeb4d8] sm:text-sm">Last updated: December 25, 2026</p>

          <div className="mt-7 space-y-6 text-[15px] leading-relaxed text-[#d2d7ee]">
            <section className="rounded-2xl border border-[#a855f7]/15 bg-[#0c0926]/45 p-5 transition hover:border-[#38bdf8]/35">
              <h2 className="font-display text-xl font-semibold text-[#e0f2fe]">
                1. What we collect
              </h2>
              <ul className="mt-2.5 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-[#c6cde8]">
                <li>
                  <strong className="text-[#f4f2ff]">Sky owners (Google or Email/Password Sign-In):</strong> Your Firebase account ID,
                  display name, email (managed by Firebase Auth), and sky name so you can
                  manage your sky and open wishes on January 1, 2027, at 12:00 AM IST
                  (UTC+5:30).
                </li>
                <li>
                  <strong className="text-[#f4f2ff]">Visitors (no account required):</strong> Only the nickname you
                  type, your chosen firework color &amp; shape, and the wish message you
                  submit (up to 500 characters).
                </li>
                <li>
                  <strong className="text-[#f4f2ff]">Abuse prevention:</strong> Short-lived in-memory IP rate-limit
                  timestamps on our submission endpoint and a local browser cooldown key
                  to keep skies spam-free.
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-[#a855f7]/15 bg-[#0c0926]/45 p-5 transition hover:border-[#38bdf8]/35">
              <h2 className="font-display text-xl font-semibold text-[#e0f2fe]">
                2. How the midnight seal &amp; moderation work
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#c6cde8]">
                Public lantern appearance data (nickname, color, shape, and launch status)
                is stored separately from the wish text. Firestore security rules enforce
                the midnight lock for regular users: sky owners and visitors cannot read a
                wish document in the app until the server clock reaches January 1, 2027,
                at 12:00 AM IST (UTC+5:30). Authorized website administrators have
                restricted moderation access to review messages and remove abusive or
                harmful content.
              </p>
            </section>

            <section className="rounded-2xl border border-[#a855f7]/15 bg-[#0c0926]/45 p-5 transition hover:border-[#38bdf8]/35">
              <h2 className="font-display text-xl font-semibold text-[#e0f2fe]">
                3. Sharing codes &amp; privacy
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#c6cde8]">
                Each sky receives a 4-digit share code (plus an unguessable direct link).
                Skies and codes cannot be browsed or listed publicly. Anyone with the
                4-digit code can view the unlit rockets and add a new firework wish, while
                only the signed-in owner can read wishes after midnight.
              </p>
            </section>

            <section className="rounded-2xl border border-[#a855f7]/15 bg-[#0c0926]/45 p-5 transition hover:border-[#38bdf8]/35">
              <h2 className="font-display text-xl font-semibold text-[#e0f2fe]">
                4. Moderation, reporting &amp; deletion
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#c6cde8]">
                Sky owners can delete any firework (removing both the rocket and its sealed
                wish) or report abusive content at any time. Owners can also delete an
                entire sky from their dashboard.
              </p>
            </section>

            <section className="rounded-2xl border border-[#a855f7]/15 bg-[#0c0926]/45 p-5 transition hover:border-[#38bdf8]/35">
              <h2 className="font-display text-xl font-semibold text-[#e0f2fe]">
                5. Third-party services &amp; no ads
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#c6cde8]">
                Midnight Wishes runs on Google Firebase (Authentication and Cloud
                Firestore). We do not sell your data, run behavioral advertising, or share
                private wishes with third parties.
              </p>
            </section>

            <section className="rounded-2xl border border-[#a855f7]/15 bg-[#0c0926]/45 p-5 transition hover:border-[#38bdf8]/35">
              <h2 className="font-display text-xl font-semibold text-[#e0f2fe]">
                6. Demo mode
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#c6cde8]">
                When trying the Demo Sky, all demo rockets and wishes stay strictly inside
                your browser&apos;s local storage and are never sent to a server.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
