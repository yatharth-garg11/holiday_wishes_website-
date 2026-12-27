import React, { useId } from "react";

interface GoldenStringLightsProps {
  /** Subtle dimming factor (0..1) applied during the final 10-second countdown hush. */
  dimAmount?: number;
}

interface HangingLight {
  x: number;
  wireY: number;
  drop: number;
  r: number;
  color: string;
  glow: string;
  dur: number;
  delay: number;
}

/**
 * Deterministic hanging golden string lights (festoon wire + delicate fairy drops)
 * positioned across the top edge of SkyBackdrop screens. Kept higher in the center
 * so the Midnight Wishes logo, auth card, and header actions stay completely clear.
 */
const HANGING_LIGHTS: ReadonlyArray<HangingLight> = [
  // Left drape (x: 0 -> 480)
  { x: 42, wireY: 16, drop: 44, r: 3.1, color: "#FFFBEB", glow: "#FDE68A", dur: 3.1, delay: 0.2 },
  { x: 92, wireY: 26, drop: 26, r: 2.6, color: "#FEF3C7", glow: "#F5D076", dur: 3.8, delay: 0.9 },
  { x: 146, wireY: 32, drop: 52, r: 3.2, color: "#FFFBEB", glow: "#FDE68A", dur: 2.9, delay: 1.5 },
  { x: 204, wireY: 35, drop: 22, r: 2.5, color: "#FDE68A", glow: "#F5D076", dur: 4.1, delay: 0.4 },
  { x: 262, wireY: 34, drop: 40, r: 2.9, color: "#FFFBEB", glow: "#FDE68A", dur: 3.4, delay: 1.1 },
  { x: 322, wireY: 30, drop: 20, r: 2.5, color: "#FEF3C7", glow: "#F5D076", dur: 3.7, delay: 2.0 },
  { x: 382, wireY: 22, drop: 34, r: 2.8, color: "#FFFBEB", glow: "#FDE68A", dur: 3.2, delay: 0.7 },
  { x: 438, wireY: 13, drop: 18, r: 2.4, color: "#FDE68A", glow: "#F5D076", dur: 3.9, delay: 1.4 },

  // Center gentle high drape (x: 480 -> 960 — short drops to frame logo/controls cleanly)
  { x: 518, wireY: 14, drop: 22, r: 2.6, color: "#FFFBEB", glow: "#FDE68A", dur: 3.5, delay: 0.3 },
  { x: 584, wireY: 21, drop: 14, r: 2.3, color: "#FEF3C7", glow: "#F5D076", dur: 4.0, delay: 1.2 },
  { x: 652, wireY: 25, drop: 20, r: 2.6, color: "#FFFBEB", glow: "#FDE68A", dur: 3.0, delay: 1.9 },
  { x: 720, wireY: 26, drop: 14, r: 2.4, color: "#FDE68A", glow: "#FDE68A", dur: 3.6, delay: 0.6 },
  { x: 788, wireY: 25, drop: 22, r: 2.6, color: "#FFFBEB", glow: "#FDE68A", dur: 3.3, delay: 1.7 },
  { x: 856, wireY: 21, drop: 14, r: 2.3, color: "#FEF3C7", glow: "#F5D076", dur: 4.2, delay: 0.8 },
  { x: 922, wireY: 14, drop: 24, r: 2.6, color: "#FFFBEB", glow: "#FDE68A", dur: 3.1, delay: 1.3 },

  // Right drape (x: 960 -> 1440)
  { x: 1002, wireY: 13, drop: 18, r: 2.4, color: "#FDE68A", glow: "#F5D076", dur: 3.7, delay: 0.5 },
  { x: 1058, wireY: 22, drop: 36, r: 2.8, color: "#FFFBEB", glow: "#FDE68A", dur: 3.2, delay: 1.8 },
  { x: 1118, wireY: 30, drop: 20, r: 2.5, color: "#FEF3C7", glow: "#F5D076", dur: 4.0, delay: 0.1 },
  { x: 1178, wireY: 34, drop: 42, r: 3.0, color: "#FFFBEB", glow: "#FDE68A", dur: 3.0, delay: 1.0 },
  { x: 1236, wireY: 35, drop: 22, r: 2.5, color: "#FDE68A", glow: "#F5D076", dur: 3.8, delay: 1.6 },
  { x: 1294, wireY: 32, drop: 54, r: 3.2, color: "#FFFBEB", glow: "#FDE68A", dur: 3.3, delay: 0.4 },
  { x: 1348, wireY: 26, drop: 28, r: 2.6, color: "#FEF3C7", glow: "#F5D076", dur: 3.6, delay: 2.1 },
  { x: 1398, wireY: 16, drop: 46, r: 3.1, color: "#FFFBEB", glow: "#FDE68A", dur: 2.9, delay: 0.9 },
];

export function GoldenStringLights({ dimAmount = 0 }: GoldenStringLightsProps) {
  const uid = useId().replace(/:/g, "");
  const haloId = `goldBulbHalo-${uid}`;
  const wireGradId = `goldWireGrad-${uid}`;
  const opacity = Math.max(0.28, 1 - dimAmount * 0.6);

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden transition-opacity duration-700 ease-out"
      style={{ opacity }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 112"
        preserveAspectRatio="xMidYMin slice"
        className="block h-[96px] w-full sm:h-[112px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.92" />
            <stop offset="28%" stopColor="#FDE68A" stopOpacity="0.52" />
            <stop offset="62%" stopColor="#F59E0B" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={wireGradId} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5D076" stopOpacity="0.15" />
            <stop offset="18%" stopColor="#F5D076" stopOpacity="0.58" />
            <stop offset="50%" stopColor="#FEF3C7" stopOpacity="0.62" />
            <stop offset="82%" stopColor="#F5D076" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#F5D076" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {/* Three graceful draped festoon wires */}
        <path
          d="M-10 4 Q230 62 480 6 Q720 46 960 6 Q1210 62 1450 4"
          stroke={`url(#${wireGradId})`}
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Delicate vertical light drops + warm glowing golden bulbs */}
        {HANGING_LIGHTS.map((light, i) => {
          const bulbY = light.wireY + light.drop;
          return (
            <g key={i}>
              <line
                x1={light.x}
                y1={light.wireY}
                x2={light.x}
                y2={bulbY - light.r * 0.6}
                stroke="#F5D076"
                strokeOpacity="0.34"
                strokeWidth="0.9"
              />
              {/* Tiny socket cap */}
              <rect
                x={light.x - 1.3}
                y={bulbY - light.r - 1.6}
                width="2.6"
                height="2.4"
                rx="0.6"
                fill="#D4AF63"
                fillOpacity="0.72"
              />
              {/* Soft outer halo + bright filament bulb */}
              <g
                className="animate-bulb-twinkle"
                style={
                  {
                    "--bulb-dur": `${light.dur}s`,
                    "--bulb-delay": `${light.delay}s`,
                  } as React.CSSProperties
                }
              >
                <circle
                  cx={light.x}
                  cy={bulbY}
                  r={light.r * 4.8}
                  fill={`url(#${haloId})`}
                />
                <circle
                  cx={light.x}
                  cy={bulbY}
                  r={light.r}
                  fill={light.color}
                />
                <circle
                  cx={light.x}
                  cy={bulbY}
                  r={light.r * 1.45}
                  fill={light.glow}
                  fillOpacity="0.28"
                />
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
