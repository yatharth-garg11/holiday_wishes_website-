import React from "react";

const LEFT_GARLAND_BULBS: ReadonlyArray<{
  cx: number;
  cy: number;
  color: string;
  r: number;
  dur: number;
  delay: number;
}> = [
  { cx: 28, cy: 16, color: "#fde68a", r: 2.8, dur: 2.8, delay: 0 },
  { cx: 70, cy: 33, color: "#7dd3fc", r: 2.5, dur: 3.6, delay: 0.5 },
  { cx: 118, cy: 44, color: "#d8b4fe", r: 2.6, dur: 3.1, delay: 1.1 },
  { cx: 170, cy: 47, color: "#fef08a", r: 2.9, dur: 2.6, delay: 0.3 },
  { cx: 222, cy: 41, color: "#38bdf8", r: 2.4, dur: 3.9, delay: 0.9 },
  { cx: 274, cy: 27, color: "#c084fc", r: 2.5, dur: 3.3, delay: 1.5 },
  { cx: 322, cy: 9, color: "#fde68a", r: 2.3, dur: 2.9, delay: 0.6 },
];

const RIGHT_GARLAND_BULBS: ReadonlyArray<{
  cx: number;
  cy: number;
  color: string;
  r: number;
  dur: number;
  delay: number;
}> = [
  { cx: 38, cy: 9, color: "#7dd3fc", r: 2.3, dur: 3.4, delay: 0.4 },
  { cx: 88, cy: 27, color: "#fde68a", r: 2.7, dur: 2.7, delay: 1.0 },
  { cx: 140, cy: 41, color: "#c084fc", r: 2.5, dur: 3.8, delay: 0.2 },
  { cx: 192, cy: 47, color: "#38bdf8", r: 2.8, dur: 3.0, delay: 1.4 },
  { cx: 244, cy: 44, color: "#fef08a", r: 2.6, dur: 2.5, delay: 0.8 },
  { cx: 292, cy: 33, color: "#d8b4fe", r: 2.5, dur: 3.5, delay: 1.2 },
  { cx: 332, cy: 16, color: "#7dd3fc", r: 2.8, dur: 2.9, delay: 0.1 },
];

const SPARKLES: ReadonlyArray<{
  x: number;
  y: number;
  size: number;
  color: string;
  dur: number;
  delay: number;
}> = [
  { x: 11, y: 17, size: 9, color: "#fde68a", dur: 3.6, delay: 0.2 },
  { x: 25, y: 13, size: 7, color: "#7dd3fc", dur: 4.2, delay: 1.4 },
  { x: 37, y: 11, size: 6, color: "#e9d5ff", dur: 3.9, delay: 0.8 },
  { x: 64, y: 13, size: 6, color: "#fde68a", dur: 4.5, delay: 1.1 },
  { x: 76, y: 15, size: 9, color: "#7dd3fc", dur: 3.4, delay: 0.4 },
  { x: 89, y: 21, size: 7, color: "#fef08a", dur: 4.0, delay: 1.8 },
  { x: 18, y: 26, size: 6, color: "#7dd3fc", dur: 4.6, delay: 2.0 },
  { x: 83, y: 28, size: 6, color: "#d8b4fe", dur: 3.8, delay: 0.6 },
];

const CLOCK_TICKS = Array.from({ length: 60 }, (_, i) => i);

/**
 * Festive midnight-navy homescreen backdrop crafted for the 2026 -> 2027 transition.
 * Layers our bespoke winter NYE skyline illustration with crisp vector 2026 -> 2027
 * typography, a subtle rotating midnight clock dial, and twinkling fairy garlands.
 */
export function HomeFestiveBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Deep midnight navy base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #03091b 0%, #071436 42%, #0c1f4e 76%, #112659 100%)",
        }}
      />

      {/* Bespoke generated dark navy winter NYE panoramic artwork */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-nye-navy.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-bottom"
      />

      {/* Balanced midnight-navy contrast scrim behind central hero text while keeping edges vibrant */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 62% 48% at 50% 42%, rgba(3, 10, 30, 0.72) 0%, rgba(5, 14, 40, 0.36) 58%, rgba(3, 8, 24, 0.08) 100%)",
        }}
      />

      {/* Soft top vignette so navbar stays crisp */}
      <div
        className="absolute inset-x-0 top-0 h-28"
        style={{
          background: "linear-gradient(180deg, rgba(2, 7, 22, 0.78) 0%, transparent 100%)",
        }}
      />

      {/* Subtle celestial midnight clock ring behind hero */}
      <div className="absolute left-1/2 top-[39%] -translate-x-1/2 -translate-y-1/2 opacity-22 sm:opacity-28">
        <svg
          viewBox="0 0 440 440"
          className="h-[320px] w-[320px] sm:h-[440px] sm:w-[440px] lg:h-[520px] lg:w-[520px]"
          fill="none"
        >
          <defs>
            <linearGradient id="clockRingGrad" x1="0" y1="0" x2="440" y2="440" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#A855F7" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <circle cx="220" cy="220" r="206" stroke="url(#clockRingGrad)" strokeWidth="1" strokeDasharray="3 7" />
          <circle cx="220" cy="220" r="186" stroke="#7DD3FC" strokeOpacity="0.22" strokeWidth="0.9" />

          <g className="animate-clock-slow">
            {CLOCK_TICKS.map((t) => {
              const angle = t * 6;
              const isHour = t % 5 === 0;
              return (
                <line
                  key={t}
                  x1="220"
                  y1={isHour ? "36" : "42"}
                  x2="220"
                  y2={isHour ? "50" : "48"}
                  stroke={isHour ? "#FDE68A" : "#7DD3FC"}
                  strokeOpacity={isHour ? "0.7" : "0.32"}
                  strokeWidth={isHour ? "1.8" : "1"}
                  strokeLinecap="round"
                  transform={`rotate(${angle} 220 220)`}
                />
              );
            })}
          </g>

          {/* 11:59 hands pointing almost to midnight */}
          <line
            x1="220"
            y1="220"
            x2="220"
            y2="92"
            stroke="#FDE68A"
            strokeOpacity="0.25"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            x1="220"
            y1="220"
            x2="204"
            y2="114"
            stroke="#7DD3FC"
            strokeOpacity="0.25"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="220" cy="220" r="3.5" fill="#FDE68A" fillOpacity="0.4" />
        </svg>
      </div>

      {/* Crisp animated 2026 -> 2027 sky watermark framing the upper-left and upper-right skies */}
      <div className="absolute inset-x-0 top-[14%] hidden justify-center md:flex lg:top-[15%]">
        <svg
          viewBox="0 0 1200 180"
          className="w-full max-w-[1260px] px-4 opacity-75"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="year2026Grad" x1="20" y1="20" x2="290" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.58" />
              <stop offset="68%" stopColor="#7DD3FC" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="year2027Grad" x1="890" y1="20" x2="1170" y2="130" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.72" />
              <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#C084FC" stopOpacity="0.78" />
            </linearGradient>
            <linearGradient id="bridgeArc" x1="260" y1="110" x2="920" y2="110" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#64748B" stopOpacity="0.12" />
              <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.55" />
              <stop offset="70%" stopColor="#FDE68A" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#C084FC" stopOpacity="0.5" />
            </linearGradient>
            <filter id="glow2027" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Animated stardust transition arc curving from 2026 to 2027 */}
          <path
            d="M275 112 C 445 18, 755 18, 925 106"
            stroke="url(#bridgeArc)"
            strokeWidth="1.4"
            strokeDasharray="6 10"
            className="animate-dash-flow"
          />

          {/* Gently fading 2026 on left */}
          <text
            x="160"
            y="122"
            textAnchor="middle"
            className="font-display"
            fontSize="82"
            fontWeight="600"
            letterSpacing="7"
            fill="url(#year2026Grad)"
            stroke="#CBD5E1"
            strokeOpacity="0.16"
            strokeWidth="0.9"
          >
            2026
          </text>
          <circle cx="290" cy="86" r="2" fill="#7DD3FC" fillOpacity="0.5" className="animate-twinkle" />
          <circle cx="316" cy="72" r="1.4" fill="#CBD5E1" fillOpacity="0.4" />

          {/* Luminous emerging 2027 on right */}
          <text
            x="1040"
            y="122"
            textAnchor="middle"
            className="font-display"
            fontSize="86"
            fontWeight="600"
            letterSpacing="7"
            fill="url(#year2027Grad)"
            filter="url(#glow2027)"
          >
            2027
          </text>
          <path
            d="M1146 42 L1149 51 L1158 54 L1149 57 L1146 66 L1143 57 L1134 54 L1143 51 Z"
            fill="#FEF08A"
            fillOpacity="0.82"
            className="animate-twinkle"
          />
          <circle cx="932" cy="58" r="2.2" fill="#38BDF8" fillOpacity="0.72" className="animate-twinkle" />
          <circle cx="972" cy="40" r="1.6" fill="#FDE68A" fillOpacity="0.65" />
        </svg>
      </div>

      {/* Top-left delicate fairy string lights */}
      <svg
        viewBox="0 0 360 66"
        className="absolute left-0 top-0 h-14 w-56 opacity-80 sm:h-18 sm:w-80 lg:w-96"
        fill="none"
      >
        <path
          d="M-4 4 C 76 58, 224 66, 344 -4"
          stroke="#CBD5E1"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        {LEFT_GARLAND_BULBS.map((b, i) => (
          <g key={i}>
            <circle cx={b.cx} cy={b.cy} r={b.r * 2.8} fill={b.color} fillOpacity="0.18" />
            <circle
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill={b.color}
              className="animate-bulb-twinkle"
              style={
                {
                  "--bulb-dur": `${b.dur}s`,
                  "--bulb-delay": `${b.delay}s`,
                } as React.CSSProperties
              }
            />
          </g>
        ))}
      </svg>

      {/* Top-right delicate fairy string lights */}
      <svg
        viewBox="0 0 360 66"
        className="absolute right-0 top-0 hidden h-14 w-56 opacity-80 sm:block sm:h-18 sm:w-80 lg:w-96"
        fill="none"
      >
        <path
          d="M16 -4 C 136 66, 284 58, 364 4"
          stroke="#CBD5E1"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        {RIGHT_GARLAND_BULBS.map((b, i) => (
          <g key={i}>
            <circle cx={b.cx} cy={b.cy} r={b.r * 2.8} fill={b.color} fillOpacity="0.18" />
            <circle
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill={b.color}
              className="animate-bulb-twinkle"
              style={
                {
                  "--bulb-dur": `${b.dur}s`,
                  "--bulb-delay": `${b.delay}s`,
                } as React.CSSProperties
              }
            />
          </g>
        ))}
      </svg>

      {/* Subtle twinkling 4-point diamond stars */}
      {SPARKLES.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className="animate-twinkle absolute"
          style={
            {
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              "--tw-dur": `${s.dur}s`,
              "--tw-delay": `${s.delay}s`,
            } as React.CSSProperties
          }
          fill="none"
        >
          <path
            d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8L12 1Z"
            fill={s.color}
          />
        </svg>
      ))}
    </div>
  );
}
