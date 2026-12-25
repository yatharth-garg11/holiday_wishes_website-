"use client";

import React, { useState } from "react";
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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#02040a]/78 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-title"
    >
      <div className="animate-sheet-up glass-panel w-full max-w-sm rounded-3xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500/18 text-amber-300">
              <Flag className="h-4 w-4" />
            </div>
            <div>
              <h3 id="report-title" className="font-display text-lg font-semibold text-[#fff3d2]">
                Report Wish
              </h3>
              <p className="text-[11px] text-[#9eb0d1]">Rocket from {rocket.nickname}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#9eb0d1] hover:bg-white/10 hover:text-white"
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
                className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                  reason === preset
                    ? "border-amber-300/60 bg-amber-400/18 text-amber-100"
                    : "border-white/12 bg-white/5 text-[#b7c6e4] hover:border-white/25"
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
            className="w-full resize-none rounded-xl border border-white/15 bg-[#060b1f]/80 px-3 py-2 text-xs text-[#f8f5ee] outline-none focus:border-amber-300/60"
          />

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-[#dce4f5] hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-bold text-[#141108] hover:bg-amber-300 disabled:opacity-60"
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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#02040a]/78 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-title"
    >
      <div className="animate-sheet-up glass-panel w-full max-w-sm rounded-3xl p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-500/18 text-rose-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 id="delete-title" className="font-display text-lg font-semibold text-[#fff3d2]">
              Remove Firework?
            </h3>
            <p className="text-xs text-[#9eb0d1]">
              Removes &ldquo;{rocket.nickname}&rdquo;&apos;s rocket & sealed wish forever.
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-[#dce4f5] hover:bg-white/10"
          >
            Keep It
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-3 py-2.5 text-xs font-bold text-white hover:bg-rose-400 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? "Removing…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
