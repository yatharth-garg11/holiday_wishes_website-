"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Flag, Trash2, X } from "lucide-react";
import { MAX_REPORT_REASON_LENGTH } from "@/lib/constants";
import type { Rocket } from "@/lib/types";
import { reportWishSchema } from "@/lib/validation";

interface ReportModalProps {
  rocket: Rocket | null;
  onClose: () => void;
  onConfirm: (rocket: Rocket, reason: string) => Promise<void>;
}

const PRESET_REASONS = [
  "Spam or promotional link",
  "Harassment or unkind language",
  "Inappropriate content",
];

export function ReportModal({ rocket, onClose, onConfirm }: ReportModalProps) {
  const [reason, setReason] = useState(PRESET_REASONS[0]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!rocket) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rocket, saving, onClose]);

  if (!rocket) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = reportWishSchema.safeParse({ reason });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please include a short reason.");
      return;
    }
    setSaving(true);
    try {
      await onConfirm(rocket, parsed.data.reason);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-[60] flex items-center justify-center bg-[#02010a]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-sheet-up glass-panel relative w-full max-w-sm rounded-3xl border-[#a855f7]/35 p-5 shadow-[0_24px_64px_rgba(0,0,0,0.68),0_0_32px_rgba(124,58,237,0.2)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-300/30 bg-amber-500/18 text-amber-300">
              <Flag className="h-4 w-4" />
            </div>
            <div>
              <h3 id="report-title" className="font-display text-lg font-semibold text-[#f4f2ff]">
                Report Wish
              </h3>
              <p className="text-[11px] text-[#9ea3c9]">Lantern from {rocket.nickname}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="relative z-20 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#a855f7]/25 bg-white/5 text-[#c8cbe8] transition hover:border-[#38bdf8]/60 hover:bg-white/12 hover:text-white active:scale-95"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {PRESET_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={`min-h-[32px] rounded-full border px-3 py-1 text-[11px] transition active:scale-95 ${
                  reason === preset
                    ? "border-amber-300/60 bg-amber-400/18 text-amber-100"
                    : "border-[#a855f7]/20 bg-white/5 text-[#b8bce0] hover:border-[#38bdf8]/40"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value.slice(0, MAX_REPORT_REASON_LENGTH))}
            rows={3}
            maxLength={MAX_REPORT_REASON_LENGTH}
            placeholder="Describe what is wrong..."
            className="w-full resize-none rounded-xl border border-[#a855f7]/25 bg-[#060417]/85 px-3 py-2 text-xs text-[#f4f2ff] outline-none transition focus:border-[#38bdf8]/65 focus:ring-2 focus:ring-[#38bdf8]/20"
          />

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="btn-ghost-glow min-h-[42px] rounded-xl px-3 py-2.5 text-xs font-semibold text-[#e6e2ff]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-bold text-[#141108] transition hover:bg-amber-300 active:scale-[0.98] disabled:opacity-60"
            >
              {saving ? "Sending…" : "Submit Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteConfirmModalProps {
  rocket: Rocket | null;
  onClose: () => void;
  onConfirm: (rocket: Rocket) => Promise<void>;
}

export function DeleteConfirmModal({ rocket, onClose, onConfirm }: DeleteConfirmModalProps) {
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!rocket) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rocket, deleting, onClose]);

  if (!rocket) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm(rocket);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-[60] flex items-center justify-center bg-[#02010a]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onClose();
      }}
    >
      <div className="animate-sheet-up glass-panel relative w-full max-w-sm rounded-3xl border-[#a855f7]/35 p-5 shadow-[0_24px_64px_rgba(0,0,0,0.68),0_0_32px_rgba(124,58,237,0.2)]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rose-400/30 bg-rose-500/18 text-rose-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 id="delete-title" className="font-display text-lg font-semibold text-[#f4f2ff]">
              Remove Lantern?
            </h3>
            <p className="text-xs text-[#9ea3c9]">
              Removes &ldquo;{rocket.nickname}&rdquo;&apos;s lantern &amp; sealed wish forever.
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="btn-ghost-glow min-h-[42px] rounded-xl px-3 py-2.5 text-xs font-semibold text-[#e6e2ff]"
          >
            Keep It
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-3 py-2.5 text-xs font-bold text-white shadow-[0_0_18px_rgba(244,63,94,0.3)] transition hover:bg-rose-400 active:scale-[0.98] disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? "Removing…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
