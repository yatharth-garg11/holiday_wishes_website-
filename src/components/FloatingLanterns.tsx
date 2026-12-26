import React from "react";

interface RisingLantern {
  left: string;
  scale: number;
  dur: number;
  delay: number;
  drift: number;
  opacity: number;
  tint: "gold" | "blue";
}

/**
 * Exactly 2 sky lanterns on each side (left & right), offset in phase so
 * 1-2 glowing lanterns drift very slowly from the bottom horizon upward at a time.
 * Pure CSS transform/opacity for buttery 60fps with zero JS overhead.
 */
const LANTERNS: ReadonlyArray<RisingLantern> = [
  // Left side
  { left: "9%", scale: 0.96, dur: 28, delay: -6, drift: 18, opacity: 0.9, tint: "gold" },
  { left: "18%", scale: 0.68, dur: 34, delay: -21, drift: -14, opacity: 0.78, tint: "blue" },
  // Right side
  { left: "82%", scale: 0.74, dur: 32, delay: -14, drift: -16, opacity: 0.82, tint: "gold" },
  { left: "91%", scale: 0.92, dur: 30, delay: -2, drift: 14, opacity: 0.9, tint: "gold" },
];

export function FloatingLanterns() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {LANTERNS.map((l, i) => {
        const isGold = l.tint === "gold";
        return (
          <div
            key={i}
            className="animate-lantern-rise absolute top-0"
            style={
              {
                left: l.left,
                opacity: 0,
                "--lantern-scale": l.scale,
                "--lantern-dur": `${l.dur}s`,
                "--lantern-delay": `${l.delay}s`,
                "--lantern-drift": `${l.drift}px`,
                "--lantern-opacity": l.opacity,
              } as React.CSSProperties
            }
          >
            {/* Outer warm atmospheric halo */}
            <div
              className="animate-lantern-flame absolute -inset-4 rounded-full blur-md"
              style={{
                background: isGold
                  ? "radial-gradient(circle, rgba(254,240,138,0.42) 0%, rgba(245,158,11,0.16) 55%, transparent 78%)"
                  : "radial-gradient(circle, rgba(186,230,253,0.42) 0%, rgba(56,189,248,0.16) 55%, transparent 78%)",
              }}
            />

            {/* Illustrated paper sky lantern */}
            <svg
              viewBox="0 0 28 36"
              className="relative h-9 w-7 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)] sm:h-11 sm:w-8"
              fill="none"
            >
              <defs>
                <linearGradient
                  id={`lanternBody-${i}`}
                  x1="14"
                  y1="2"
                  x2="14"
                  y2="30"
                  gradientUnits="userSpaceOnUse"
                >
                  {isGold ? (
                    <>
                      <stop offset="0%" stopColor="#FFF7ED" />
                      <stop offset="35%" stopColor="#FDE68A" />
                      <stop offset="78%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#B45309" />
                    </>
                  ) : (
                    <>
                      <stop offset="0%" stopColor="#F0F9FF" />
                      <stop offset="38%" stopColor="#BAE6FD" />
                      <stop offset="80%" stopColor="#38BDF8" />
                      <stop offset="100%" stopColor="#1D4ED8" />
                    </>
                  )}
                </linearGradient>
              </defs>

              {/* Soft paper dome */}
              <path
                d="M14 2C8 2 4.5 7 5 14L7.2 27.5C7.4 28.8 8.4 29.8 9.8 29.8H18.2C19.6 29.8 20.6 28.8 20.8 27.5L23 14C23.5 7 20 2 14 2Z"
                fill={`url(#lanternBody-${i})`}
              />
              {/* Subtle vertical paper ribs */}
              <path
                d="M14 2.5C11.2 8 10.6 18 11.4 29.5M14 2.5C16.8 8 17.4 18 16.6 29.5"
                stroke={isGold ? "#FEF3C7" : "#E0F2FE"}
                strokeOpacity="0.45"
                strokeWidth="0.7"
              />
              {/* Inner glowing flame core */}
              <ellipse
                cx="14"
                cy="25.5"
                rx="3.4"
                ry="2.6"
                fill="#FFFFFF"
                fillOpacity="0.88"
                className="animate-lantern-flame"
                style={{ transformOrigin: "14px 25.5px" }}
              />
              {/* Delicate bottom rim */}
              <rect
                x="8.2"
                y="29.3"
                width="11.6"
                height="1.6"
                rx="0.8"
                fill={isGold ? "#92400E" : "#1E40AF"}
              />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
