import React from "react";
import { GoldenStringLights } from "./GoldenStringLights";

/**
 * Deterministic star catalog so server and client render identical star positions
 * with zero hydration mismatch.
 */
const STARS: ReadonlyArray<{
  x: number;
  y: number;
  r: number;
  o: number;
  dur: number;
  delay: number;
  tint?: "purple" | "blue";
}> = [
  { x: 6, y: 8, r: 1.2, o: 0.85, dur: 3.8, delay: 0.2 },
  { x: 14, y: 15, r: 0.9, o: 0.55, dur: 4.5, delay: 1.1, tint: "blue" },
  { x: 22, y: 6, r: 1.4, o: 0.9, dur: 5.1, delay: 0.4, tint: "purple" },
  { x: 31, y: 18, r: 0.8, o: 0.5, dur: 3.9, delay: 2.0 },
  { x: 39, y: 9, r: 1.1, o: 0.75, dur: 4.8, delay: 0.7, tint: "blue" },
  { x: 48, y: 5, r: 1.3, o: 0.85, dur: 4.2, delay: 1.5, tint: "purple" },
  { x: 56, y: 14, r: 0.9, o: 0.58, dur: 3.6, delay: 2.4 },
  { x: 64, y: 7, r: 1.2, o: 0.8, dur: 5.4, delay: 0.9, tint: "blue" },
  { x: 73, y: 16, r: 0.95, o: 0.65, dur: 4.1, delay: 1.8 },
  { x: 82, y: 6, r: 1.5, o: 0.92, dur: 4.7, delay: 0.3, tint: "blue" },
  { x: 91, y: 13, r: 1.0, o: 0.7, dur: 3.7, delay: 2.1, tint: "purple" },
  { x: 95, y: 24, r: 0.85, o: 0.55, dur: 5.0, delay: 1.3 },
  { x: 9, y: 27, r: 0.9, o: 0.62, dur: 4.4, delay: 0.6, tint: "purple" },
  { x: 18, y: 34, r: 1.25, o: 0.74, dur: 5.2, delay: 1.9, tint: "blue" },
  { x: 28, y: 26, r: 0.75, o: 0.45, dur: 3.5, delay: 0.1 },
  { x: 36, y: 37, r: 0.9, o: 0.52, dur: 4.6, delay: 2.5 },
  { x: 45, y: 22, r: 0.8, o: 0.5, dur: 4.0, delay: 0.8, tint: "purple" },
  { x: 53, y: 31, r: 1.15, o: 0.7, dur: 4.9, delay: 1.7 },
  { x: 62, y: 24, r: 0.85, o: 0.48, dur: 3.8, delay: 2.8, tint: "blue" },
  { x: 70, y: 35, r: 1.3, o: 0.8, dur: 5.3, delay: 0.5, tint: "purple" },
  { x: 79, y: 29, r: 0.8, o: 0.52, dur: 4.3, delay: 1.4 },
  { x: 88, y: 34, r: 1.1, o: 0.68, dur: 3.9, delay: 2.2, tint: "blue" },
  { x: 4, y: 46, r: 0.85, o: 0.48, dur: 4.7, delay: 0.9 },
  { x: 15, y: 52, r: 1.0, o: 0.55, dur: 5.0, delay: 1.6, tint: "blue" },
  { x: 26, y: 48, r: 0.75, o: 0.4, dur: 3.7, delay: 2.6 },
  { x: 35, y: 56, r: 1.1, o: 0.6, dur: 4.4, delay: 0.3, tint: "purple" },
  { x: 47, y: 44, r: 0.85, o: 0.5, dur: 5.1, delay: 1.2 },
  { x: 58, y: 50, r: 1.0, o: 0.58, dur: 4.0, delay: 2.0, tint: "blue" },
  { x: 68, y: 45, r: 0.75, o: 0.44, dur: 3.6, delay: 0.7 },
  { x: 77, y: 53, r: 0.95, o: 0.55, dur: 4.8, delay: 1.8, tint: "purple" },
  { x: 86, y: 48, r: 0.85, o: 0.5, dur: 4.2, delay: 2.3 },
  { x: 94, y: 43, r: 1.15, o: 0.64, dur: 5.4, delay: 0.4, tint: "blue" },
  { x: 11, y: 65, r: 0.75, o: 0.35, dur: 4.5, delay: 1.0 },
  { x: 29, y: 64, r: 0.85, o: 0.38, dur: 3.9, delay: 2.1, tint: "purple" },
  { x: 49, y: 62, r: 0.8, o: 0.36, dur: 4.6, delay: 0.5 },
  { x: 72, y: 63, r: 0.9, o: 0.4, dur: 5.0, delay: 1.5, tint: "blue" },
  { x: 90, y: 61, r: 0.75, o: 0.35, dur: 4.1, delay: 2.7 },
  { x: 3, y: 19, r: 1.0, o: 0.6, dur: 4.4, delay: 1.2, tint: "blue" },
  { x: 41, y: 14, r: 0.85, o: 0.52, dur: 5.1, delay: 0.6 },
  { x: 60, y: 39, r: 1.1, o: 0.62, dur: 4.3, delay: 1.9, tint: "purple" },
  { x: 84, y: 21, r: 0.9, o: 0.58, dur: 3.9, delay: 0.8 },
  { x: 21, y: 41, r: 0.8, o: 0.46, dur: 4.7, delay: 2.2, tint: "blue" },
];

interface SkyBackdropProps {
  festiveGlow?: boolean;
  /** 0..1 intensity during the final 10-second countdown (darkens sky & boosts star glow). */
  finaleIntensity?: number;
}

export function SkyBackdrop({ festiveGlow = false, finaleIntensity = 0 }: SkyBackdropProps) {
  const clamped = Math.max(0, Math.min(1, finaleIntensity));
  const starBoost = 1 + clamped * 0.95;

  return (
    <div className="bg-layer-fixed z-0" aria-hidden="true">
      {/* Deep cinematic obsidian-to-indigo-to-violet gradient sky */}
      <div
        className="absolute inset-0"
        style={{
          background: festiveGlow
            ? "linear-gradient(180deg, #03020a 0%, #09061f 30%, #140f3b 62%, #211252 84%, #101f4d 100%)"
            : "linear-gradient(180deg, #04030c 0%, #07051b 34%, #0f0b30 66%, #181042 86%, #0c1738 100%)",
        }}
      />

      {/* Gradual darkening veil during final 10 seconds before midnight */}
      {clamped > 0 && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out"
          style={{
            backgroundColor: "#010106",
            opacity: clamped * 0.68,
          }}
        />
      )}

      {/* Subtle cinematic zenith grid vignette for high-end depth */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(192,132,252,0.9) 1px, transparent 0)",
          backgroundSize: "48px 48px",
          maskImage: "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.8) 38%, transparent 88%)",
          WebkitMaskImage:
            "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.8) 38%, transparent 88%)",
        }}
      />

      {/* Subtle static aurora borealis curtain sweeping gently across the night sky */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[62vh] min-h-[360px] overflow-hidden"
        style={{
          opacity: Math.max(0.25, 0.58 - clamped * 0.25),
          maskImage:
            "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.9) 34%, rgba(0,0,0,0.55) 70%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.9) 34%, rgba(0,0,0,0.55) 70%, transparent 100%)",
        }}
      >
        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="xMidYMin slice"
          className="h-full w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="staticAuroraCurtainA" x1="0" y1="0" x2="1440" y2="260" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="22%" stopColor="#2DD4BF" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#38BDF8" stopOpacity="0.24" />
              <stop offset="72%" stopColor="#A855F7" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="staticAuroraCurtainB" x1="120" y1="80" x2="1320" y2="380" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A855F7" stopOpacity="0" />
              <stop offset="30%" stopColor={festiveGlow ? "#F5D076" : "#818CF8"} stopOpacity={festiveGlow ? "0.22" : "0.2"} />
              <stop offset="56%" stopColor="#2DD4BF" stopOpacity="0.24" />
              <stop offset="80%" stopColor="#38BDF8" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
            <filter id="staticAuroraBlur" x="-10%" y="-20%" width="120%" height="140%">
              <feGaussianBlur stdDeviation="28" />
            </filter>
          </defs>
          <g filter="url(#staticAuroraBlur)">
            <path
              d="M-60 220 C 180 70, 420 260, 720 130 C 1020 10, 1240 210, 1500 95 L 1500 280 C 1220 355, 980 185, 700 315 C 420 430, 180 245, -60 355 Z"
              fill="url(#staticAuroraCurtainA)"
            />
            <path
              d="M-40 160 C 240 290, 520 55, 860 195 C 1140 305, 1300 130, 1490 190 L 1490 325 C 1260 265, 1080 415, 800 320 C 500 215, 220 390, -40 295 Z"
              fill="url(#staticAuroraCurtainB)"
            />
          </g>
        </svg>
      </div>

      {/* Drifting top-center violet/electric-blue aurora (kissed with champagne gold at midnight) */}
      <div
        className="animate-aurora-a absolute -top-28 left-1/2 h-[420px] w-[780px] rounded-full blur-[52px] will-change-transform sm:blur-[96px]"
        style={{
          background: festiveGlow
            ? "radial-gradient(ellipse at center, rgba(245, 208, 118, 0.24) 0%, rgba(168, 85, 247, 0.26) 42%, rgba(56, 189, 248, 0.14) 64%, transparent 78%)"
            : "radial-gradient(ellipse at center, rgba(124, 58, 237, 0.28) 0%, rgba(14, 165, 233, 0.16) 50%, transparent 74%)",
        }}
      />

      {/* Right-side electric blue nebula wash */}
      <div
        className="animate-aurora-b absolute -right-28 top-[18%] h-[360px] w-[420px] rounded-full blur-[48px] will-change-transform sm:blur-[90px]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0, 212, 255, 0.22) 0%, rgba(59, 130, 246, 0.12) 46%, transparent 74%)",
        }}
      />

      {/* Left-side royal purple nebula wash */}
      <div
        className="animate-aurora-c absolute -left-24 top-[36%] h-[380px] w-[420px] rounded-full blur-[48px] will-change-transform sm:blur-[92px]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(168, 85, 247, 0.24) 0%, rgba(99, 102, 241, 0.12) 48%, transparent 74%)",
        }}
      />

      {/* Horizon atmospheric glow (warms softly with pristine gold at midnight) */}
      <div
        className="absolute bottom-0 left-1/2 h-80 w-[145%] -translate-x-1/2 blur-3xl"
        style={{
          background: festiveGlow
            ? "radial-gradient(ellipse at 50% 100%, rgba(245, 208, 118, 0.26) 0%, rgba(168, 85, 247, 0.18) 38%, rgba(56, 189, 248, 0.14) 58%, transparent 76%)"
            : "radial-gradient(ellipse at 50% 100%, rgba(56, 189, 248, 0.18) 0%, rgba(124, 58, 237, 0.18) 40%, transparent 74%)",
        }}
      />

      {/* Crisp twinkling starfield (glows progressively brighter during final 10s countdown) */}
      <div
        className="absolute inset-0 transition-[filter,transform] duration-700 ease-out"
        style={{
          filter: clamped > 0 ? `brightness(${starBoost.toFixed(2)})` : undefined,
        }}
      >
        {STARS.map((s, i) => {
          const isGoldGlint = festiveGlow && i % 5 === 0;
          const color = isGoldGlint
            ? "#FDE68A"
            : s.tint === "purple"
              ? "#D8B4FE"
              : s.tint === "blue"
                ? "#7DD3FC"
                : "#F1F5FF";
          const glow = isGoldGlint || clamped > 0.35
            ? "0 0 12px rgba(253, 230, 138, 0.96), 0 0 22px rgba(125, 211, 252, 0.55)"
            : s.tint === "purple"
              ? "0 0 9px rgba(192, 132, 252, 0.9)"
              : s.tint === "blue"
                ? "0 0 9px rgba(56, 189, 248, 0.9)"
                : "0 0 6px rgba(226, 232, 255, 0.65)";

          return (
            <span
              key={i}
              className="animate-twinkle absolute rounded-full"
              style={
                {
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  width: `${s.r * (clamped > 0 ? 2 + clamped * 0.8 : 2)}px`,
                  height: `${s.r * (clamped > 0 ? 2 + clamped * 0.8 : 2)}px`,
                  opacity: Math.min(1, s.o + clamped * 0.4),
                  backgroundColor: color,
                  boxShadow: glow,
                  "--tw-dur": `${clamped > 0 ? Math.max(1.2, s.dur * 0.45) : s.dur}s`,
                  "--tw-delay": `${s.delay}s`,
                } as React.CSSProperties
              }
            />
          );
        })}
      </div>

      {/* Subtle luminous crescent moon on upper right */}
      <svg
        viewBox="0 0 80 80"
        className="animate-float-subtle absolute right-5 top-16 h-12 w-12 opacity-80 sm:right-10 sm:top-20 sm:h-16 sm:w-16 lg:right-16"
        fill="none"
      >
        <defs>
          <radialGradient id="moonHaloAurora" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={festiveGlow ? "#FEF3C7" : "#7DD3FC"} stopOpacity="0.38" />
            <stop offset="55%" stopColor={festiveGlow ? "#F5D076" : "#A855F7"} stopOpacity="0.18" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="moonFaceAurora" x1="20" y1="18" x2="54" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={festiveGlow ? "#FFFBEB" : "#F0F9FF"} />
            <stop offset="55%" stopColor={festiveGlow ? "#FDE68A" : "#BAE6FD"} />
            <stop offset="100%" stopColor={festiveGlow ? "#F5D076" : "#D8B4FE"} />
          </linearGradient>
        </defs>
        <circle cx="40" cy="40" r="38" fill="url(#moonHaloAurora)" />
        <path
          d="M45 20C36.5 21.8 30.8 29.8 31.6 38.7C32.5 47.4 39.7 54.1 48.5 54.1C51 54.1 53.3 53.6 55.4 52.6C51.6 56.8 46.1 59.5 39.9 59.5C28.4 59.5 19 50.1 19 38.6C19 27.1 28.4 17.7 39.9 17.7C41.7 17.7 43.4 17.9 45 18.4V20Z"
          fill="url(#moonFaceAurora)"
          fillOpacity="0.92"
        />
      </svg>
      {/* Delicate golden string light hangings across the top edge */}
      <GoldenStringLights dimAmount={clamped} />
    </div>
  );
}
