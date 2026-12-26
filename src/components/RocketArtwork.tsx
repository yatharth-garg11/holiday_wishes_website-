import React, { useId } from "react";
import { COLOR_MAP } from "@/lib/constants";
import type { FireworkColor, FireworkShape } from "@/lib/types";

interface RocketGlyphProps {
  color: FireworkColor;
  shape: FireworkShape;
  lit: boolean;
  readyToBurst: boolean;
  className?: string;
}

/**
 * Illustrated glowing paper sky lantern (light parachute) reflecting the
 * sender's chosen firework color customization.
 * - Before midnight: sealed floating paper lantern with soft inner glow & delicate ribs.
 * - At midnight (readyToBurst): radiant pulsing halo & flickering flame spark inviting tap.
 * - Already opened (lit): bright haloed burst emblem showing the chosen firework shape.
 */
export function RocketGlyph({
  color,
  shape,
  lit,
  readyToBurst,
  className = "h-16 w-12",
}: RocketGlyphProps) {
  const uid = useId().replace(/:/g, "");
  const palette = COLOR_MAP[color];

  if (lit) {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        <div
          className="absolute inset-0 rounded-full opacity-60 blur-md"
          style={{ backgroundColor: palette.primary }}
        />
        <ShapeIcon
          shape={shape}
          color={palette.primary}
          accent={palette.secondary}
          className="relative h-11 w-11 drop-shadow-[0_0_10px_rgba(255,245,200,0.45)]"
        />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 48 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`lanternDome-${uid}`} x1="24" y1="6" x2="24" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="28%" stopColor={palette.secondary} />
          <stop offset="72%" stopColor={palette.primary} />
          <stop offset="100%" stopColor={palette.rocketBody} />
        </linearGradient>
        <radialGradient id={`lanternHalo-${uid}`} cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor={palette.secondary} stopOpacity={readyToBurst ? "0.52" : "0.28"} />
          <stop offset="55%" stopColor={palette.primary} stopOpacity={readyToBurst ? "0.24" : "0.1"} />
          <stop offset="100%" stopColor={palette.primary} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Atmospheric glow halo surrounding the lantern */}
      <ellipse cx="24" cy="30" rx="22" ry="26" fill={`url(#lanternHalo-${uid})`} />

      {/* Outer luminous paper lantern body (classic sky lantern / parachute silhouette) */}
      <path
        d="M24 6C13.5 6 7.5 14 8.2 26.5L12.2 47.2C12.6 49.2 14.3 50.6 16.4 50.6H31.6C33.7 50.6 35.4 49.2 35.8 47.2L39.8 26.5C40.5 14 34.5 6 24 6Z"
        fill={`url(#lanternDome-${uid})`}
      />

      {/* Soft translucent inner highlight on left side */}
      <path
        d="M24 8C15.8 8.4 11.4 15 11.8 26L14.8 43C16.2 40.5 17.2 24 19.5 12.5C20.4 9.5 22.1 8.2 24 8Z"
        fill="#FFFFFF"
        fillOpacity="0.24"
      />

      {/* Delicate bamboo paper ribs */}
      <path
        d="M24 6.5C18.5 16 17.5 34 19 50.2M24 6.5C29.5 16 30.5 34 29 50.2"
        stroke="#FFFFFF"
        strokeOpacity="0.38"
        strokeWidth="0.95"
      />
      <path
        d="M9.8 21.5C17 24 31 24 38.2 21.5"
        stroke="#FFFFFF"
        strokeOpacity="0.24"
        strokeWidth="0.8"
      />
      <path
        d="M11.6 36.5C18 38.4 30 38.4 36.4 36.5"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="0.8"
      />

      {/* Top crown cap */}
      <ellipse cx="24" cy="6.8" rx="4.2" ry="1.4" fill="#FFFFFF" fillOpacity="0.55" />

      {/* Warm inner flame core shining through the bottom of the paper lantern */}
      <ellipse
        cx="24"
        cy="42.5"
        rx={readyToBurst ? "6.5" : "5.2"}
        ry={readyToBurst ? "5.2" : "4"}
        fill="#FFFBEB"
        fillOpacity={readyToBurst ? "0.95" : "0.78"}
        className={readyToBurst ? "animate-fuse-spark" : undefined}
        style={readyToBurst ? { transformOrigin: "24px 42.5px" } : undefined}
      />
      <ellipse cx="24" cy="43.5" rx="2.6" ry="2.2" fill="#FFFFFF" fillOpacity="0.95" />

      {/* Bottom bamboo collar ring */}
      <rect
        x="14.2"
        y="49.8"
        width="19.6"
        height="3.2"
        rx="1.6"
        fill={palette.rocketBody}
        stroke="#FFFFFF"
        strokeOpacity="0.3"
        strokeWidth="0.6"
      />

      {/* Delicate hanging cords / tassel tail */}
      <line x1="18.2" y1="53" x2="19.8" y2="57.2" stroke={palette.secondary} strokeOpacity="0.65" strokeWidth="0.9" />
      <line x1="29.8" y1="53" x2="28.2" y2="57.2" stroke={palette.secondary} strokeOpacity="0.65" strokeWidth="0.9" />
      <circle cx="24" cy="57.2" r="1.4" fill={palette.secondary} fillOpacity="0.8" />

      {/* Extra twinkling spark when midnight has arrived and lantern is ready to open */}
      {readyToBurst && (
        <g className="animate-fuse-spark" style={{ transformOrigin: "24px 58px" }}>
          <path
            d="M24 53L25.1 56.9L29 58L25.1 59.1L24 63L22.9 59.1L19 58L22.9 56.9L24 53Z"
            fill="#FFF7D6"
          />
        </g>
      )}
    </svg>
  );
}

interface ShapeIconProps {
  shape: FireworkShape;
  color?: string;
  accent?: string;
  className?: string;
}

export function ShapeIcon({
  shape,
  color = "#C084FC",
  accent = "#7DD3FC",
  className = "h-7 w-7",
}: ShapeIconProps) {
  switch (shape) {
    case "peony":
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="2.6" fill={accent} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="18"
              y1="18"
              x2="18"
              y2="5.5"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              transform={`rotate(${deg} 18 18)`}
              strokeDasharray="1 5.5 6 2"
            />
          ))}
          {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((deg) => (
            <circle
              key={deg}
              cx="18"
              cy="8.5"
              r="1.35"
              fill={accent}
              transform={`rotate(${deg} 18 18)`}
            />
          ))}
        </svg>
      );
    case "starburst":
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <path
            d="M18 3L20.8 14.2L32 11L23 18L32 25L20.8 21.8L18 33L15.2 21.8L4 25L13 18L4 11L15.2 14.2L18 3Z"
            fill={color}
            fillOpacity="0.9"
          />
          <circle cx="18" cy="18" r="3" fill={accent} />
        </svg>
      );
    case "willow":
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <circle cx="18" cy="11" r="2.2" fill={accent} />
          <path d="M18 11C12 12 8 18 7 29" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M18 11C14 14 12 20 12 31" stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85" />
          <path d="M18 11C18 17 18 23 18 31" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M18 11C22 14 24 20 24 31" stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85" />
          <path d="M18 11C24 12 28 18 29 29" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "ring":
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="11" stroke={color} strokeWidth="2.2" strokeDasharray="2.5 3.8" />
          <circle cx="18" cy="18" r="6" stroke={accent} strokeWidth="1.2" strokeOpacity="0.6" />
          <circle cx="18" cy="18" r="2" fill={accent} />
        </svg>
      );
    case "heart":
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <path
            d="M18 29.5C18 29.5 6.5 22 6.5 13.8C6.5 9.8 9.6 7 13.2 7C15.5 7 17.2 8.2 18 9.8C18.8 8.2 20.5 7 22.8 7C26.4 7 29.5 9.8 29.5 13.8C29.5 22 18 29.5 18 29.5Z"
            stroke={color}
            strokeWidth="2.2"
            strokeDasharray="2 3"
            strokeLinecap="round"
            fill={color}
            fillOpacity="0.16"
          />
          <circle cx="18" cy="17.5" r="2" fill={accent} />
        </svg>
      );
    case "chrysanthemum":
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="18"
              y1="14"
              x2="18"
              y2={deg % 60 === 0 ? "4.5" : "8"}
              stroke={deg % 60 === 0 ? color : accent}
              strokeWidth={deg % 60 === 0 ? "2" : "1.5"}
              strokeLinecap="round"
              transform={`rotate(${deg} 18 18)`}
            />
          ))}
          <circle cx="18" cy="18" r="3" fill={accent} />
        </svg>
      );
  }
}
