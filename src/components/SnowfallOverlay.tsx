import React from "react";

interface Snowflake {
  x: number;
  size: number;
  opacity: number;
  dur: number;
  delay: number;
  drift: number;
  blur?: boolean;
  tint?: "blue" | "violet";
}

/**
 * Deterministic subtle snowflake catalog so server & client render identically
 * with zero hydration mismatch and instant gentle snowfall on first paint.
 */
const FLAKES: ReadonlyArray<Snowflake> = [
  { x: 4, size: 2.5, opacity: 0.55, dur: 17, delay: -3, drift: 18 },
  { x: 8, size: 3.5, opacity: 0.65, dur: 14, delay: -11, drift: -22, tint: "blue" },
  { x: 12, size: 2, opacity: 0.42, dur: 21, delay: -6, drift: 14 },
  { x: 16, size: 4.2, opacity: 0.38, dur: 13, delay: -2, drift: 26, blur: true },
  { x: 20, size: 2.4, opacity: 0.58, dur: 18, delay: -14, drift: -16 },
  { x: 25, size: 1.8, opacity: 0.45, dur: 23, delay: -8, drift: 12, tint: "violet" },
  { x: 29, size: 3.2, opacity: 0.6, dur: 15, delay: -5, drift: -20 },
  { x: 34, size: 2.2, opacity: 0.48, dur: 19, delay: -16, drift: 16, tint: "blue" },
  { x: 38, size: 3.8, opacity: 0.36, dur: 14, delay: -9, drift: -24, blur: true },
  { x: 43, size: 2, opacity: 0.5, dur: 22, delay: -1, drift: 15 },
  { x: 47, size: 2.8, opacity: 0.62, dur: 16, delay: -12, drift: -18 },
  { x: 52, size: 1.8, opacity: 0.4, dur: 24, delay: -7, drift: 12 },
  { x: 56, size: 4.0, opacity: 0.35, dur: 13, delay: -10, drift: 24, blur: true, tint: "blue" },
  { x: 61, size: 2.5, opacity: 0.55, dur: 18, delay: -4, drift: -16 },
  { x: 65, size: 3.0, opacity: 0.58, dur: 15, delay: -13, drift: 20 },
  { x: 70, size: 2.0, opacity: 0.44, dur: 20, delay: -15, drift: -14, tint: "violet" },
  { x: 74, size: 3.6, opacity: 0.62, dur: 14, delay: -6, drift: 19 },
  { x: 79, size: 2.2, opacity: 0.48, dur: 19, delay: -2, drift: -17 },
  { x: 83, size: 4.4, opacity: 0.32, dur: 12, delay: -8, drift: 28, blur: true },
  { x: 88, size: 2.4, opacity: 0.54, dur: 17, delay: -11, drift: -15, tint: "blue" },
  { x: 92, size: 1.9, opacity: 0.42, dur: 22, delay: -5, drift: 13 },
  { x: 96, size: 3.1, opacity: 0.6, dur: 16, delay: -14, drift: -21 },
  // Second delicate wave offset in phase for soft density
  { x: 6, size: 2.0, opacity: 0.38, dur: 21, delay: -17, drift: 14 },
  { x: 14, size: 2.9, opacity: 0.48, dur: 16, delay: -1, drift: -18, tint: "blue" },
  { x: 23, size: 2.3, opacity: 0.42, dur: 20, delay: -13, drift: 16 },
  { x: 31, size: 1.7, opacity: 0.36, dur: 24, delay: -4, drift: -12 },
  { x: 41, size: 3.3, opacity: 0.5, dur: 15, delay: -15, drift: 22, tint: "violet" },
  { x: 49, size: 2.1, opacity: 0.44, dur: 19, delay: -8, drift: -15 },
  { x: 58, size: 2.7, opacity: 0.48, dur: 17, delay: -3, drift: 17 },
  { x: 67, size: 1.8, opacity: 0.38, dur: 23, delay: -12, drift: -13, tint: "blue" },
  { x: 76, size: 3.0, opacity: 0.46, dur: 16, delay: -10, drift: 20 },
  { x: 86, size: 2.2, opacity: 0.42, dur: 20, delay: -16, drift: -16 },
  { x: 94, size: 2.6, opacity: 0.5, dur: 18, delay: -7, drift: 18 },
];

export function SnowfallOverlay() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {FLAKES.map((flake, i) => {
        const bg =
          flake.tint === "blue"
            ? "#bae6fd"
            : flake.tint === "violet"
              ? "#e9d5ff"
              : "#f1f5ff";
        const glow =
          flake.tint === "blue"
            ? "0 0 6px rgba(125, 211, 252, 0.55)"
            : flake.tint === "violet"
              ? "0 0 6px rgba(216, 180, 254, 0.5)"
              : "0 0 5px rgba(241, 245, 255, 0.45)";

        return (
          <span
            key={i}
            className="animate-snowfall absolute top-0 rounded-full"
            style={
              {
                left: `${flake.x}%`,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                backgroundColor: bg,
                boxShadow: glow,
                filter: flake.blur ? "blur(1.2px)" : undefined,
                opacity: 0,
                "--snow-opacity": flake.opacity,
                "--snow-dur": `${flake.dur}s`,
                "--snow-delay": `${flake.delay}s`,
                "--snow-drift": `${flake.drift}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
