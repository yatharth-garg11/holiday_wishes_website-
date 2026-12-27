"use client";

import React, { useState } from "react";
import { Check, Copy, Link2, MessageCircle, Share2 } from "lucide-react";

interface ShareBarProps {
  skyName: string;
  shareUrl: string;
  shareCode?: string;
  compact?: boolean;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

export function ShareBar({ skyName, shareUrl, shareCode, compact = false }: ShareBarProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const origin = (() => {
    try {
      return shareUrl ? new URL(shareUrl).origin : "";
    } catch {
      return "";
    }
  })();

  const shareMessage = shareCode
    ? `Add a secret firework wish to "${skyName}" for New Year's Eve! Open Midnight Wishes${origin ? ` (${origin})` : ""}, tap "Enter a Sky Code", and type: ${shareCode}`
    : `Add a secret firework wish to "${skyName}" for New Year's Eve! It stays sealed until midnight: ${shareUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const handleCopyCode = async () => {
    if (!shareCode) return;
    if (await copyText(shareCode)) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    }
  };

  const handleCopyLink = async () => {
    if (await copyText(shareUrl)) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${skyName} — Midnight Wishes`,
          text: shareCode
            ? `Send a private firework wish to "${skyName}"! Enter sky code ${shareCode}.`
            : `Send a private firework wish to "${skyName}". It stays sealed until midnight!`,
          url: shareCode && origin ? origin : shareUrl,
        });
      } catch {
        // User cancelled share dialog.
      }
    } else if (shareCode) {
      await handleCopyCode();
    } else {
      await handleCopyLink();
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={shareCode ? handleCopyCode : handleCopyLink}
          className="btn-ghost-glow inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-[#f0ecff]"
          aria-label={shareCode ? "Copy 4-digit sky code" : "Copy share link"}
        >
          {copiedCode || copiedLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#7dd3fc]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#c084fc]" />
              <span className={shareCode ? "font-mono tracking-wider text-[#bae6fd]" : ""}>
                {shareCode ?? "Copy"}
              </span>
            </>
          )}
        </button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-3.5 text-sm font-semibold text-emerald-100 transition hover:border-emerald-300/60 hover:bg-emerald-500/30 active:scale-95"
          aria-label="Share on WhatsApp"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      </div>
    );
  }

  return (
    <div className="relative space-y-2.5">
      {shareCode ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#38bdf8]/35 bg-[#060417]/90 px-4 py-3 shadow-[inset_0_0_24px_rgba(124,58,237,0.16)]">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b8bde0]">
              4-Digit Sky Code
            </p>
            <p className="electric-shimmer-text mt-0.5 font-display text-2xl font-bold tracking-[0.28em] tabular-nums sm:text-3xl">
              {shareCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="btn-electric inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold"
          >
            {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiedCode ? "Copied!" : "Copy Code"}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-[#a855f7]/25 bg-[#060417]/85 px-3.5 py-2.5">
          <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-[#cfd4f0]">
            {shareUrl}
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="btn-electric inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-bold"
          >
            {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiedLink ? "Copied!" : "Copy"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/18 px-3.5 py-2.5 text-sm font-semibold text-emerald-100 transition hover:border-emerald-300/60 hover:bg-emerald-500/28 hover:shadow-[0_0_16px_rgba(16,185,129,0.22)] active:scale-[0.98]"
        >
          <MessageCircle className="h-4 w-4 text-emerald-300" />
          Share on WhatsApp
        </a>
        <button
          type="button"
          onClick={handleNativeShare}
          className="btn-ghost-glow inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#f0ecff]"
        >
          <Share2 className="h-4 w-4 text-[#38bdf8]" />
          More Options
        </button>
      </div>

      {shareCode && (
        <div className="flex justify-center pt-0.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium text-[#b2b8dc] transition hover:text-[#7dd3fc] active:scale-95"
          >
            {copiedLink ? (
              <>
                <Check className="h-3 w-3 text-[#7dd3fc]" />
                Direct link copied
              </>
            ) : (
              <>
                <Link2 className="h-3 w-3" />
                Copy direct link instead
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
