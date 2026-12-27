import React, { useId } from "react";

interface ExtraStar {
  x: number;
  y: number;
  r: number;
  o: number;
  minWishes: number;
  tint?: "purple" | "blue" | "gold" | "teal";
  spark?: boolean;
  dur: number;
  delay: number;
}

/**
 * Deterministic progressive star catalog. As `wishCount` increases, higher-threshold
 * stars softly awaken across the night sky with zero hydration mismatch and zero runtime cost.
 */
const EXTRA_STARS: ReadonlyArray<ExtraStar> = (() => {
  const tints: Array<ExtraStar["tint"]> = [
    undefined,
    "blue",
    "purple",
    "gold",
    "teal",
    undefined,
    "blue",
  ];
  const list: ExtraStar[] = [];
  for (let i = 0; i < 84; i += 1) {
    // Deterministic LCG-style hash for organic star distribution
    const h1 = ((i * 73 + 19) * 37) % 1000;
    const h2 = ((i * 151 + 41) * 53) % 1000;
    const h3 = ((i * 29 + 11) * 17) % 100;
    const x = 2 + (h1 / 1000) * 96;
    const y = 3 + (h2 / 1000) * 74;
    const minWishes = 1 + Math.floor((i / 84) * 15);
    const spark = i % 11 === 0 && minWishes >= 3;
    const tint = tints[i % tints.length];
    const r = spark ? 1.8 : 0.75 + (h3 / 100) * 0.95;
    const o = 0.45 + (h3 / 100) * 0.5;
    const dur = 3.2 + ((i * 13) % 30) / 10;
    const delay = ((i * 19) % 40) / 10;
    list.push({ x, y, r, o, minWishes, tint, spark, dur, delay });
  }
  return list;
})();

const DISTANT_LANTERNS: ReadonlyArray<{
  x: number;
  y: number;
  size: number;
  color: string;
  minWishes: number;
  delay: number;
  dur: number;
}> = [
  { x: 9, y: 58, size: 7, color: "#fde68a", minWishes: 5, delay: 0.4, dur: 9.5 },
  { x: 18, y: 46, size: 5.5, color: "#bae6fd", minWishes: 7, delay: 1.8, dur: 11 },
  { x: 32, y: 63, size: 6, color: "#e9d5ff", minWishes: 9, delay: 2.6, dur: 10 },
  { x: 67, y: 59, size: 6.5, color: "#fde68a", minWishes: 6, delay: 1.1, dur: 10.5 },
  { x: 81, y: 49, size: 5.5, color: "#99f6e4", minWishes: 10, delay: 0.7, dur: 11.5 },
  { x: 91, y: 61, size: 7, color: "#f5d076", minWishes: 12, delay: 2.1, dur: 9.8 },
  { x: 46, y: 54, size: 5, color: "#fecdd3", minWishes: 14, delay: 1.5, dur: 12 },
];

interface SkyUniverseLayersProps {
  wishCount: number;
  festiveGlow?: boolean;
  finaleBoost?: number;
}

/**
 * Evolving cosmic layers rendered inside SkyBackdrop when `wishCount` is provided:
 * - Soft Milky-Way stardust band (3+ wishes, blooms brightly at 15+)
 * - Delicate celestial constellations connecting remembered wishes
 * - Progressive starfield (+84 stars + 4-point diamond glints)
 * - Tiny warm distant background lanterns drifting quietly far behind the main sky
 */
export function SkyUniverseLayers({
  wishCount,
  festiveGlow = false,
  finaleBoost = 1,
}: SkyUniverseLayersProps) {
  const uid = useId().replace(/:/g, "");
  const count = Math.max(0, wishCount);
  const progress = Math.min(1, count / 16);

  const milkyOpacity =
    count >= 2 ? Math.min(0.68, ((count - 1) / 14) * 0.68) : 0;
  const constLeftOpacity =
    count >= 3 ? Math.min(0.55, ((count - 2) / 5) * 0.55) : 0;
  const constRightOpacity =
    count >= 7 ? Math.min(0.58, ((count - 6) / 6) * 0.58) : 0;
  const constCrownOpacity =
    count >= 12 ? Math.min(0.65, ((count - 11) / 5) * 0.65) : 0;

  return (
    <div
      className="pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-out"
      style={{
        filter: finaleBoost > 1 ? `brightness(${finaleBoost.toFixed(2)})` : undefined,
      }}
      aria-hidden="true"
    >
      {/* Sweeping Milky-Way cosmic stardust band */}
      {milkyOpacity > 0 && (
        <div
          className="absolute inset-0 transition-opacity duration-1000 ease-out"
          style={{ opacity: milkyOpacity }}
        >
          <svg
            viewBox="0 0 1440 800"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id={`mwBand-${uid}`}
                x1="80"
                y1="720"
                x2="1360"
                y2="80"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#7C3AED" stopOpacity="0" />
                <stop offset="28%" stopColor="#6366F1" stopOpacity="0.18" />
                <stop
                  offset="52%"
                  stopColor={festiveGlow ? "#FDE68A" : "#38BDF8"}
                  stopOpacity={festiveGlow ? "0.24" : "0.22"}
                />
                <stop offset="76%" stopColor="#C084FC" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </linearGradient>
              <filter id={`mwDustBlur-${uid}`} x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur stdDeviation="32" />
              </filter>
            </defs>
            <g filter={`url(#mwDustBlur-${uid})`}>
              <path
                d="M-60 660 C 260 510, 560 440, 860 300 C 1100 185, 1280 110, 1500 20 L 1500 185 C 1270 295, 1080 390, 820 500 C 520 625, 220 695, -60 790 Z"
                fill={`url(#mwBand-${uid})`}
              />
            </g>
          </svg>
        </div>
      )}

      {/* Delicate celestial constellations */}
      {(constLeftOpacity > 0 || constRightOpacity > 0 || constCrownOpacity > 0) && (
        <svg
          viewBox="0 0 1440 760"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Left constellation — unlocks at 3+ wishes */}
          {constLeftOpacity > 0 && (
            <g
              className="transition-opacity duration-1000 ease-out"
              style={{ opacity: constLeftOpacity }}
            >
              <path
                d="M110 265 L178 212 L252 238 L302 182 L368 216"
                stroke="#7DD3FC"
                strokeOpacity="0.45"
                strokeWidth="0.9"
                strokeDasharray="3 4"
              />
              {[
                [110, 265],
                [178, 212],
                [252, 238],
                [302, 182],
                [368, 216],
              ].map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="2.2" fill="#E0F2FE" />
              ))}
            </g>
          )}

          {/* Right constellation — unlocks at 7+ wishes */}
          {constRightOpacity > 0 && (
            <g
              className="transition-opacity duration-1000 ease-out"
              style={{ opacity: constRightOpacity }}
            >
              <path
                d="M1070 230 L1142 186 L1204 224 L1282 174 L1338 242 M1204 224 L1236 286"
                stroke={festiveGlow ? "#FDE68A" : "#C084FC"}
                strokeOpacity="0.48"
                strokeWidth="0.9"
                strokeDasharray="3 4"
              />
              {[
                [1070, 230],
                [1142, 186],
                [1204, 224],
                [1282, 174],
                [1338, 242],
                [1236, 286],
              ].map(([cx, cy], idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r="2.2"
                  fill={festiveGlow ? "#FEF3C7" : "#F3E8FF"}
                />
              ))}
            </g>
          )}

          {/* Zenith crown constellation — unlocks at 12+ wishes */}
          {constCrownOpacity > 0 && (
            <g
              className="transition-opacity duration-1000 ease-out"
              style={{ opacity: constCrownOpacity }}
            >
              <path
                d="M578 118 L646 86 L720 110 L794 82 L862 118"
                stroke="#FDE68A"
                strokeOpacity="0.46"
                strokeWidth="0.9"
                strokeDasharray="2.5 4"
              />
              {[
                [578, 118],
                [646, 86],
                [720, 110],
                [794, 82],
                [862, 118],
              ].map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="2.4" fill="#FFFBEB" />
              ))}
            </g>
          )}
        </svg>
      )}

      {/* Progressive extra starfield (+84 stars + 4-point diamond glints) */}
      {EXTRA_STARS.map((s, i) => {
        if (count < s.minWishes) return null;
        const color =
          festiveGlow && i % 4 === 0
            ? "#FDE68A"
            : s.tint === "gold"
              ? "#FEF08A"
              : s.tint === "teal"
                ? "#99F6E4"
                : s.tint === "purple"
                  ? "#D8B4FE"
                  : s.tint === "blue"
                    ? "#7DD3FC"
                    : "#F8FAFF";

        if (s.spark) {
          return (
            <svg
              key={i}
              viewBox="0 0 20 20"
              className="animate-twinkle absolute"
              style={
                {
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  width: `${10 + progress * 5}px`,
                  height: `${10 + progress * 5}px`,
                  opacity: Math.min(1, s.o + progress * 0.25),
                  filter: `drop-shadow(0 0 6px ${color})`,
                  "--tw-dur": `${s.dur}s`,
                  "--tw-delay": `${s.delay}s`,
                } as React.CSSProperties
              }
            >
              <path
                d="M10 1L11.8 8.2L19 10L11.8 11.8L10 19L8.2 11.8L1 10L8.2 8.2L10 1Z"
                fill={color}
              />
            </svg>
          );
        }

        return (
          <span
            key={i}
            className="animate-twinkle absolute rounded-full transition-opacity duration-700 ease-out"
            style={
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: `${s.r * 2}px`,
                height: `${s.r * 2}px`,
                opacity: Math.min(1, s.o * (0.65 + progress * 0.4)),
                backgroundColor: color,
                boxShadow: `0 0 ${6 + progress * 6}px ${color}`,
                "--tw-dur": `${s.dur}s`,
                "--tw-delay": `${s.delay}s`,
              } as React.CSSProperties
            }
          />
        );
      })}

      {/* Tiny warm distant lanterns drifting softly in the deep sky behind the main lanterns */}
      {DISTANT_LANTERNS.map((d, i) => {
        if (count < d.minWishes) return null;
        return (
          <span
            key={i}
            className="animate-lantern-float absolute rounded-full opacity-55"
            style={
              {
                left: `${d.x}%`,
                top: `${d.y}%`,
                width: `${d.size}px`,
                height: `${d.size * 1.25}px`,
                background: `radial-gradient(circle at 50% 45%, #FFFBEB 0%, ${d.color} 55%, transparent 100%)`,
                boxShadow: `0 0 ${d.size * 2.2}px ${d.color}`,
                "--lantern-x": `${i % 2 === 0 ? 7 : -7}px`,
                "--lantern-dur": `${d.dur}s`,
                "--lantern-delay": `${d.delay}s`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
