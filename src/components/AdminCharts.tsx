"use client";

import React, { useState } from "react";
import type { DailyMetricPoint } from "@/lib/types";

interface DailyRegistrationsChartProps {
  data: DailyMetricPoint[];
}

export function DailyRegistrationsChart({ data }: DailyRegistrationsChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.registrations));
  const totalInWindow = data.reduce((sum, d) => sum + d.registrations, 0);
  const activePoint = activeIdx !== null ? data[activeIdx] : data[data.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-[#9ea3c9]">
            Last {data.length} days (IST) ·{" "}
            <strong className="text-[#e0f2fe]">{totalInWindow}</strong> joined
          </p>
        </div>
        {activePoint && (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#38bdf8]/30 bg-[#090d2b]/80 px-3 py-1 text-[11px]">
            <span className="text-[#9ea3c9]">{activePoint.label}:</span>
            <span className="font-bold tabular-nums text-[#7dd3fc]">
              {activePoint.registrations} {activePoint.registrations === 1 ? "user" : "users"}
            </span>
          </div>
        )}
      </div>

      {/* Responsive Bar Chart */}
      <div
        className="flex h-44 items-end gap-1.5 rounded-2xl border border-[#a855f7]/18 bg-[#050414]/75 px-3 pb-3 pt-6 sm:h-48 sm:gap-2 sm:px-4"
        role="img"
        aria-label="Daily user registrations bar chart over the last 14 days"
      >
        {data.map((point, idx) => {
          const heightPct =
            point.registrations === 0
              ? 4
              : Math.max(10, Math.round((point.registrations / maxVal) * 100));
          const isHovered = activeIdx === idx;
          const isToday = idx === data.length - 1;

          return (
            <button
              key={point.dateKey}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onFocus={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
              className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
              aria-label={`${point.label}: ${point.registrations} registrations`}
            >
              {point.registrations > 0 && (
                <span
                  className={`mb-1 text-[10px] font-semibold tabular-nums transition ${
                    isHovered || isToday ? "text-[#fde68a]" : "text-[#9ea3c9] opacity-0 group-hover:opacity-100 sm:opacity-100"
                  }`}
                >
                  {point.registrations}
                </span>
              )}
              <div
                className={`w-full max-w-[26px] rounded-t-lg transition-all duration-300 ${
                  point.registrations === 0
                    ? "bg-white/10"
                    : isHovered || isToday
                      ? "bg-gradient-to-t from-[#7c3aed] via-[#38bdf8] to-[#fde68a] shadow-[0_0_16px_rgba(56,189,248,0.45)]"
                      : "bg-gradient-to-t from-[#7c3aed]/80 to-[#38bdf8]/85 group-hover:brightness-115"
                }`}
                style={{ height: `${heightPct}%` }}
              />
            </button>
          );
        })}
      </div>

      {/* X-axis sparse labels so mobile stays clean */}
      <div className="flex justify-between px-2 text-[10px] text-[#8388b0]">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span className="font-semibold text-[#7dd3fc]">Today</span>
      </div>
    </div>
  );
}

interface ActivityOverviewChartProps {
  data: DailyMetricPoint[];
}

export function ActivityOverviewChart({ data }: ActivityOverviewChartProps) {
  const maxTotal = Math.max(1, ...data.map((d) => d.skies + d.wishes));
  const totalSkies = data.reduce((sum, d) => sum + d.skies, 0);
  const totalWishes = data.reduce((sum, d) => sum + d.wishes, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[#c4b5fd]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#a855f7]" />
            Skies ({totalSkies})
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#fde68a]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#f5d076]" />
            Wishes ({totalWishes})
          </span>
        </div>
        <span className="text-[#8388b0]">14-day trend (IST)</span>
      </div>

      <div
        className="flex h-36 items-end gap-1.5 rounded-2xl border border-[#a855f7]/18 bg-[#050414]/75 px-3 pb-3 pt-4 sm:gap-2 sm:px-4"
        role="img"
        aria-label="Daily skies created and wishes sent stacked bar chart"
      >
        {data.map((point) => {
          const total = point.skies + point.wishes;
          const totalPct = total === 0 ? 4 : Math.max(10, Math.round((total / maxTotal) * 100));
          const wishesShare = total > 0 ? Math.round((point.wishes / total) * 100) : 0;
          const skiesShare = total > 0 ? 100 - wishesShare : 0;

          return (
            <div
              key={point.dateKey}
              title={`${point.label}: ${point.skies} skies, ${point.wishes} wishes`}
              className="flex h-full flex-1 flex-col items-center justify-end"
            >
              <div
                className={`flex w-full max-w-[26px] flex-col justify-end overflow-hidden rounded-t-lg ${
                  total === 0 ? "bg-white/10" : ""
                }`}
                style={{ height: `${totalPct}%` }}
              >
                {point.wishes > 0 && (
                  <div
                    className="w-full bg-gradient-to-t from-[#f59e0b] to-[#fde68a]"
                    style={{ height: `${wishesShare}%` }}
                  />
                )}
                {point.skies > 0 && (
                  <div
                    className="w-full bg-gradient-to-t from-[#7c3aed] to-[#c084fc]"
                    style={{ height: `${skiesShare}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-between px-2 text-[10px] text-[#8388b0]">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span className="font-semibold text-[#fde68a]">Today</span>
      </div>
    </div>
  );
}
