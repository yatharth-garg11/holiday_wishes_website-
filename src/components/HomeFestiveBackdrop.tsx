import React from "react";

const LEFT_GARLAND_BULBS: ReadonlyArray<{
  cx: number;
  cy: number;
  color: string;
  r: number;
  dur: number;
  delay: number;
}> = [
  { cx: 28, cy: 16, color: "#fde68a", r: 2.6, dur: 2.8, delay: 0 },
  { cx: 70, cy: 33, color: "#7dd3fc", r: 2.4, dur: 3.6, delay: 0.5 },
  { cx: 118, cy: 44, color: "#d8b4fe", r: 2.5, dur: 3.1, delay: 1.1 },
  { cx: 170, cy: 47, color: "#fef08a", r: 2.7, dur: 2.6, delay: 0.3 },
  { cx: 222, cy: 41, color: "#38bdf8", r: 2.3, dur: 3.9, delay: 0.9 },
  { cx: 274, cy: 27, color: "#c084fc", r: 2.4, dur: 3.3, delay: 1.5 },
  { cx: 322, cy: 9, color: "#fde68a", r: 2.2, dur: 2.9, delay: 0.6 },
];

const RIGHT_GARLAND_BULBS: ReadonlyArray<{
  cx: number;
  cy: number;
  color: string;
  r: number;
  dur: number;
  delay: number;
}> = [
  { cx: 38, cy: 9, color: "#7dd3fc", r: 2.2, dur: 3.4, delay: 0.4 },
  { cx: 88, cy: 27, color: "#fde68a", r: 2.6, dur: 2.7, delay: 1.0 },
  { cx: 140, cy: 41, color: "#c084fc", r: 2.4, dur: 3.8, delay: 0.2 },
  { cx: 192, cy: 47, color: "#38bdf8", r: 2.7, dur: 3.0, delay: 1.4 },
  { cx: 244, cy: 44, color: "#fef08a", r: 2.5, dur: 2.5, delay: 0.8 },
  { cx: 292, cy: 33, color: "#d8b4fe", r: 2.4, dur: 3.5, delay: 1.2 },
  { cx: 332, cy: 16, color: "#7dd3fc", r: 2.6, dur: 2.9, delay: 0.1 },
];

const SPARKLES: ReadonlyArray<{
  x: number;
  y: number;
  size: number;
  color: string;
  dur: number;
  delay: number;
}> = [
  { x: 11, y: 17, size: 8, color: "#fde68a", dur: 3.6, delay: 0.2 },
  { x: 26, y: 12, size: 6, color: "#7dd3fc", dur: 4.2, delay: 1.4 },
  { x: 74, y: 14, size: 8, color: "#7dd3fc", dur: 3.4, delay: 0.4 },
  { x: 89, y: 21, size: 7, color: "#fef08a", dur: 4.0, delay: 1.8 },
  { x: 18, y: 28, size: 6, color: "#e9d5ff", dur: 4.6, delay: 2.0 },
  { x: 83, y: 31, size: 6, color: "#d8b4fe", dur: 3.8, delay: 0.6 },
];

const CLOCK_TICKS = Array.from({ length: 60 }, (_, i) => i);

/**
 * Festive midnight-navy homescreen backdrop crafted for the 2026 -> 2027 transition.
 * Combines our firework-free winter Art-Deco clock-tower skyline illustration with
 * the reverted 2026 -> 2027 sky arc, subtle midnight clock dial, and fairy garlands.
 */
export function HomeFestiveBackdrop() {
  return (
    <div className="bg-layer-fixed z-0" aria-hidden="true">
      {/* Deep midnight navy fallback base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #03091b 0%, #071436 42%, #0c1f4e 76%, #112659 100%)",
        }}
      />

      {/* Bespoke generated firework-free dark navy winter NYE skyline */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-nye-navy.jpg"
        alt=""
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-bottom [transform:translate3d(0,0,0)]"
      />

      {/* Soft centered navy scrim keeping hero typography razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 62% 48% at 50% 42%, rgba(3, 10, 30, 0.68) 0%, rgba(5, 14, 40, 0.32) 58%, rgba(3, 8, 24, 0.08) 100%)",
        }}
      />

      {/* Soft top zenith vignette for crisp header legibility */}
      <div
        className="absolute inset-x-0 top-0 h-28"
        style={{
          background: "linear-gradient(180deg, rgba(2, 7, 22, 0.74) 0%, transparent 100%)",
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

      {/* Reverted 2026 -> 2027 sky arc framing upper-left and upper-right skies */}
      <div className="absolute inset-x-0 top-[10%] hidden justify-center md:flex lg:top-[11%]">
        <svg
          viewBox="0 0 1200 200"
          className="w-full max-w-[1320px] px-4 opacity-95"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="year2026Grad" x1="20" y1="20" x2="290" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.62" />
              <stop offset="72%" stopColor="#64748B" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id="year2027Grad" x1="890" y1="20" x2="1170" y2="130" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.92" />
              <stop offset="48%" stopColor="#FEF08A" stopOpacity="1" />
              <stop offset="100%" stopColor="#D8B4FE" stopOpacity="0.94" />
            </linearGradient>
            <linearGradient id="bridgeArc" x1="240" y1="115" x2="940" y2="115" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.2" />
              <stop offset="32%" stopColor="#38BDF8" stopOpacity="0.72" />
              <stop offset="68%" stopColor="#FDE68A" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#C084FC" stopOpacity="0.78" />
            </linearGradient>
            <filter id="glow2027" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path
            id="nyeTransitionArc"
            d="M270 120 C 445 14, 755 14, 930 112"
            stroke="url(#bridgeArc)"
            strokeWidth="2"
            strokeDasharray="8 10"
            className="animate-dash-flow"
          />

          <path
            d="M270 120 C 445 14, 755 14, 930 112"
            stroke="url(#bridgeArc)"
            strokeWidth="1"
            strokeOpacity="0.35"
          />

          <path
            d="M914 96 L933 114 L908 118"
            stroke="#FDE68A"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow2027)"
          />

          <g className="motion-reduce:hidden">
            <circle r="10" fill="#38BDF8" fillOpacity="0.22">
              <animateMotion dur="4.2s" repeatCount="indefinite" rotate="auto">
                <mpath href="#nyeTransitionArc" />
              </animateMotion>
            </circle>
            <circle r="4" fill="#FEF08A">
              <animateMotion dur="4.2s" repeatCount="indefinite" rotate="auto">
                <mpath href="#nyeTransitionArc" />
              </animateMotion>
            </circle>
          </g>

          <g opacity="0.72">
            <text
              x="150"
              y="136"
              textAnchor="middle"
              className="font-display"
              fontSize="84"
              fontWeight="600"
              letterSpacing="7"
              fill="url(#year2026Grad)"
              stroke="#CBD5E1"
              strokeOpacity="0.22"
              strokeWidth="1"
            >
              2026
            </text>
            <text
              x="150"
              y="162"
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              letterSpacing="4"
              fill="#94A3B8"
              fillOpacity="0.7"
            >
              FAREWELL
            </text>
          </g>

          <g>
            <text
              x="1050"
              y="138"
              textAnchor="middle"
              className="font-display animate-year-glow-2027"
              fontSize="94"
              fontWeight="700"
              letterSpacing="7"
              fill="url(#year2027Grad)"
              filter="url(#glow2027)"
            >
              2027
            </text>
            <text
              x="1050"
              y="164"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              letterSpacing="4"
              fill="#FDE68A"
              fillOpacity="0.88"
            >
              WELCOME
            </text>
          </g>
          <path
            d="M1156 44 L1159.5 54.5 L1170 58 L1159.5 61.5 L1156 72 L1152.5 61.5 L1142 58 L1152.5 54.5 Z"
            fill="#FEF08A"
            fillOpacity="0.92"
            className="animate-twinkle"
          />
          <circle cx="944" cy="58" r="2.6" fill="#38BDF8" fillOpacity="0.85" className="animate-twinkle" />
          <circle cx="984" cy="40" r="2" fill="#FDE68A" fillOpacity="0.75" />
        </svg>
      </div>

      {/* Delicate top-left fairy string lights */}
      <svg
        viewBox="0 0 360 66"
        className="absolute left-0 top-0 h-14 w-56 opacity-75 sm:h-18 sm:w-80 lg:w-96"
        fill="none"
      >
        <path
          d="M-4 4 C 76 58, 224 66, 344 -4"
          stroke="#CBD5E1"
          strokeOpacity="0.26"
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

      {/* Delicate top-right fairy string lights */}
      <svg
        viewBox="0 0 360 66"
        className="absolute right-0 top-0 hidden h-14 w-56 opacity-75 sm:block sm:h-18 sm:w-80 lg:w-96"
        fill="none"
      >
        <path
          d="M16 -4 C 136 66, 284 58, 364 4"
          stroke="#CBD5E1"
          strokeOpacity="0.26"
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

      {/* Subtle twinkling diamond stars */}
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
