"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import {
  detectInAppBrowser,
  getInAppBrowserLabel,
  type InAppBrowserKind,
} from "@/lib/inAppBrowser";

const DISMISS_STORAGE_KEY = "mw_inapp_banner_dismissed_v1";

async function copyCurrentUrl(url: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      // Fall through to execCommand fallback for restricted in-app WebViews.
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = url;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, url.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function InAppBrowserBanner() {
  const [browserKind, setBrowserKind] = useState<InAppBrowserKind>(null);
  const [dismissed, setDismissed] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const detected = detectInAppBrowser(window.navigator.userAgent ?? "");
      if (!detected) return;
      try {
        if (window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === "1") return;
      } catch {
        // Ignore restricted sessionStorage errors.
      }
      setBrowserKind(detected);
      setDismissed(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!browserKind || dismissed) return null;

  const appName = getInAppBrowserLabel(browserKind);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyCurrentUrl(window.location.href);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <aside
      role="status"
      aria-live="polite"
      className="safe-pb pointer-events-none fixed inset-x-3 bottom-3 z-[45] flex justify-center sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-full sm:max-w-sm sm:justify-end"
    >
      <div className="animate-sheet-up glass-panel pointer-events-auto relative w-full rounded-2xl border-[#a855f7]/40 bg-[#0b0824]/92 p-3.5 shadow-[0_12px_40px_rgba(3,2,18,0.72),0_0_24px_rgba(56,189,248,0.14)] backdrop-blur-xl sm:p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#38bdf8]/35 bg-gradient-to-br from-[#a855f7]/25 to-[#38bdf8]/20 text-[#7dd3fc]">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1 pr-6">
            <p className="text-[13px] font-semibold leading-snug text-[#f4f2ff] sm:text-sm">
              Open in your external browser
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#c6cde8] sm:text-[13px]">
              You&apos;re viewing Midnight Wishes inside {appName}. Google sign-in works
              best in an external browser.
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#a9b3d6]">
              Tap ⋮ in the top-right corner of {appName} and select{" "}
              <span className="font-medium text-[#dbeafe]">
                &ldquo;Open in external browser&rdquo;
              </span>
              .
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="btn-electric inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold tracking-wide transition active:scale-95 sm:text-[13px]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#cbd5e1] transition hover:border-white/30 hover:bg-white/10 hover:text-white active:scale-95"
              >
                Dismiss
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss browser notice"
            className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#a6abcf] transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
