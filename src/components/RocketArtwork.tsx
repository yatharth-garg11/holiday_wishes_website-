import React from "react";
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
 * Original SVG rocket illustration.
 * - Before midnight: sleek sealed paper rocket with a muted cap & small gold padlock band.
 * - At midnight (readyToBurst): glowing golden fuse spark inviting the owner to tap.
 * - Already lit: bright haloed burst emblem showing the visitor's chosen firework shape.
 */
export function RocketGlyph({
  color,
  shape,
  lit,
  readyToBurst,
  className = "h-16 w-12",
}: RocketGlyphProps) {
  const palette = COLOR_MAP[color];

  if (lit) {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        <div
          className="absolute inset-0 rounded-full blur-md opacity-60"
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
      viewBox="0 0 48 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Glow behind rocket when unlocked and waiting */}
      {readyToBurst && (
        <ellipse cx="24" cy="30" rx="18" ry="22" fill={palette.primary} fillOpacity="0.2" />
      )}

      {/* Wooden launch stick */}
      <rect x="22.8" y="47" width="2.4" height="25" rx="1.2" fill="#8A6C46" />
      <rect x="22.8" y="47" width="0.9" height="25" rx="0.4" fill="#B59365" fillOpacity="0.6" />

      {/* Lower side fins */}
      <path d="M16 42L10.5 51L17 47.5V42Z" fill={palette.rocketBody} />
      <path d="M32 42L37.5 51L31 47.5V42Z" fill={palette.rocketBody} />

      {/* Rocket cylindrical body */}
      <rect x="16" y="21" width="16" height="27" rx="2.5" fill={palette.rocketBody} />
      {/* Subtle vertical highlight */}
      <rect x="18" y="21" width="4.2" height="27" fill="#FFFFFF" fillOpacity="0.2" />
      {/* Right shade */}
      <rect x="27.5" y="21" width="4.5" height="27" fill="#050814" fillOpacity="0.26" />

      {/* Festive diagonal ribbon bands */}
      <path d="M16 29L32 24.5V28.5L16 33V29Z" fill={palette.secondary} fillOpacity="0.9" />
      <path d="M16 38L32 33.5V36.8L16 41.3V38Z" fill="#BAE6FD" fillOpacity="0.9" />

      {/* Pointed nose cone */}
      <path d="M24 5L34.5 22H13.5L24 5Z" fill={palette.primary} />
      <path d="M24 5L24 22H13.5L24 5Z" fill="#FFFFFF" fillOpacity="0.24" />
      {/* Luminous tip cap */}
      <path d="M24 5L27 10H21L24 5Z" fill="#F0F9FF" />

      {/* Violet-blue collar rings */}
      <rect x="14.5" y="20.5" width="19" height="2.6" rx="1.3" fill="#C084FC" />
      <rect x="15.5" y="46.2" width="17" height="2.4" rx="1.2" fill="#38BDF8" />

      {/* Fuse cord */}
      <path
        d="M24 48.6C24 52 27.2 52.8 26.8 56"
        stroke="#C4B5FD"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Spark when ready to burst at midnight! */}
      {readyToBurst && (
        <g className="animate-fuse-spark" style={{ transformOrigin: "26.8px 56.5px" }}>
          <circle cx="26.8" cy="56.5" r="5" fill="#38BDF8" fillOpacity="0.5" />
          <path
            d="M26.8 51L27.7 55.6L32.3 56.5L27.7 57.4L26.8 62L25.9 57.4L21.3 56.5L25.9 55.6L26.8 51Z"
            fill="#F0F9FF"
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
