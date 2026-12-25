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
    <div className="relative min-h-[100dvh] overflow-hidden">
      <SkyBackdrop />

      <header className="safe-pt relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between px-5 pb-3">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <BrandLogo className="h-8 w-8" />
          <span className="font-display text-base font-semibold text-[#fff3d2]">
            Midnight Wishes
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0c1638]/75 px-3 py-1.5 text-xs font-semibold text-[#dce4f5] hover:border-[#f5d076]/45"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Home
        </Link>
      </header>

      <main className="relative z-20 mx-auto max-w-2xl px-5 pb-16 pt-6">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-[#f5d076]">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em]">
              Privacy Policy
            </span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#fff5d8]">
            Simple, honest privacy for your holiday wishes
          </h1>
          <p className="mt-2 text-xs text-[#9eb0d1]">Last updated: December 25, 2026</p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#cfd9ec]">
            <section>
              <h2 className="font-display text-lg font-semibold text-[#fbe9b3]">
                1. What we collect
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] text-[#bccbe6]">
                <li>
                  <strong>Sky owners (Google Sign-In):</strong> Your Firebase account ID,
                  display name, email (managed by Firebase Auth), sky name, and chosen time
                  zone so you can manage your sky and open wishes at midnight.
                </li>
                <li>
                  <strong>Visitors (no account required):</strong> Only the nickname you
                  type, your chosen firework color &amp; shape, and the wish message you
                  submit (up to 500 characters).
                </li>
                <li>
                  <strong>Abuse prevention:</strong> Short-lived in-memory IP rate-limit
                  timestamps on our submission endpoint and a local browser cooldown key
                  to keep skies spam-free.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-[#fbe9b3]">
                2. How the midnight seal works
              </h2>
              <p className="mt-2 text-[13px] text-[#bccbe6]">
                Public firework appearance data (nickname, color, shape, and launch status)
                is stored separately from the private wish text. Firestore security rules
                enforce the midnight lock on the server: nobody—including the sky owner—can
                read a wish document until the server clock reaches January 1 at 00:00 in
                the sky owner&apos;s locked time zone.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-[#fbe9b3]">
                3. Sharing &amp; link secrecy
              </h2>
              <p className="mt-2 text-[13px] text-[#bccbe6]">
                Each sky uses a cryptographically random, unguessable share link. Skies
                cannot be browsed or listed publicly. Anyone with the link can view the
                unlit rockets and add a new firework wish, while only the signed-in owner
                can read wishes after midnight.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-[#fbe9b3]">
                4. Moderation, reporting &amp; deletion
              </h2>
              <p className="mt-2 text-[13px] text-[#bccbe6]">
                Sky owners can delete any firework (removing both the rocket and its sealed
                wish) or report abusive content at any time. Owners can also delete an
                entire sky from their dashboard.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-[#fbe9b3]">
                5. Third-party services &amp; no ads
              </h2>
              <p className="mt-2 text-[13px] text-[#bccbe6]">
                Midnight Wishes runs on Google Firebase (Authentication and Cloud
                Firestore). We do not sell your data, run behavioral advertising, or share
                private wishes with third parties.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-[#fbe9b3]">
                6. Demo mode
              </h2>
              <p className="mt-2 text-[13px] text-[#bccbe6]">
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
