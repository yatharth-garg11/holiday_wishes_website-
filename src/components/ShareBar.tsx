"use client";

import React, { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";

interface ShareBarProps {
  skyName: string;
  shareUrl: string;
  compact?: boolean;
}

export function ShareBar({ skyName, shareUrl, compact = false }: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  const shareMessage = `Add a secret firework wish to "${skyName}" for New Year's Eve! It stays sealed until midnight: ${shareUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for older mobile webviews
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${skyName} — Midnight Wishes`,
          text: `Send a private firework wish to "${skyName}". It stays sealed until midnight!`,
          url: shareUrl,
        });
      } catch {
        // User cancelled share dialog.
      }
    } else {
      await handleCopy();
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#f5d076]/30 bg-[#0d173a]/85 px-3 text-xs font-semibold text-[#f8e7b2] transition hover:border-[#f5d076]/60 hover:bg-[#162457] active:scale-95"
          aria-label="Copy share link"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30 active:scale-95"
          aria-label="Share on WhatsApp"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span className="hidden xs:inline sm:inline">WhatsApp</span>
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 rounded-xl border border-[#f5d076]/22 bg-[#060b1f]/80 px-3 py-2">
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#c7d4ec]">
          {shareUrl}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#f5d076] px-3 py-1.5 text-xs font-bold text-[#0c1229] transition hover:bg-[#ffe08f] active:scale-95"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/20 px-3 py-2.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-[0.98]"
        >
          <MessageCircle className="h-4 w-4 text-emerald-300" />
          Share on WhatsApp
        </a>
        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#f5d076]/28 bg-[#121f4b]/80 px-3 py-2.5 text-xs font-semibold text-[#f8f5ee] transition hover:bg-[#1a2b63] active:scale-[0.98]"
        >
          <Share2 className="h-4 w-4 text-[#f5d076]" />
          More Options
        </button>
      </div>
    </div>
  );
}
