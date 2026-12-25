import React from "react";

interface CitySkylineProps {
  isMidnight?: boolean;
  className?: string;
}

/**
 * Original layered SVG city skyline silhouette with an Art-Deco central clock tower,
 * subtle rooftop antennas, warm amber windows, and a shimmering horizon line.
 */
export function CitySkyline({ isMidnight = false, className = "" }: CitySkylineProps) {
  return (
    <div
      className={`pointer-events-none select-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 800 175"
        preserveAspectRatio="xMidYMax slice"
        className="block h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="skylineBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#162044" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#0b1128" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="skylineFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0c132d" />
            <stop offset="100%" stopColor="#050814" />
          </linearGradient>
          <radialGradient id="clockGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF0B8" stopOpacity={isMidnight ? "0.95" : "0.65"} />
            <stop offset="60%" stopColor="#F5C45E" stopOpacity={isMidnight ? "0.35" : "0.18"} />
            <stop offset="100%" stopColor="#F5C45E" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Distant softer ridge of towers */}
        <path
          d="M0 175V118H28V98H54V112H78V84H110V108H142V74H172V104H208V88H236V66H268V96H306V80H334V104H360V64H376V46H388V36L400 18L412 36V46H424V64H440V102H468V76H502V98H532V68H564V94H596V82H624V108H656V78H690V102H722V86H758V110H800V175Z"
          fill="url(#skylineBack)"
        />

        {/* Foreground architectural skyline */}
        <path
          d="M0 175V128H18V116H42V132H64V96H96V124H122V108H154V88H182V122H214V100H244V118H278V92H302V112H328V98H352V120H372V68H382V50H392V40L400 22L408 40V50H418V68H428V120H454V94H482V116H514V86H548V122H580V98H612V114H646V92H676V124H704V102H736V128H764V110H800V175Z"
          fill="url(#skylineFront)"
        />

        {/* Antenna spires */}
        <rect x="167" y="64" width="1.8" height="24" fill="#18244d" />
        <circle cx="167.9" cy="63" r="1.8" fill="#F5D076" fillOpacity="0.8" />
        <rect x="530" y="62" width="1.8" height="24" fill="#18244d" />
        <circle cx="530.9" cy="61" r="1.8" fill="#FF7B8E" fillOpacity="0.75" />
        <rect x="660" y="70" width="1.5" height="22" fill="#18244d" />
        <circle cx="660.75" cy="69" r="1.6" fill="#F5D076" fillOpacity="0.75" />

        {/* Central Art-Deco Clock Tower face */}
        <circle cx="400" cy="70" r="24" fill="url(#clockGlow)" />
        <circle
          cx="400"
          cy="70"
          r="10.5"
          fill="#FFF3C7"
          fillOpacity={isMidnight ? "0.96" : "0.84"}
          stroke="#D4A23C"
          strokeWidth="1.6"
        />
        {/* Clock hands — pointing at 12:00 at midnight, 11:58 before */}
        <line x1="400" y1="70" x2="400" y2="62.5" stroke="#182040" strokeWidth="1.5" strokeLinecap="round" />
        <line
          x1="400"
          y1="70"
          x2={isMidnight ? "400" : "396.5"}
          y2={isMidnight ? "61.5" : "63"}
          stroke="#182040"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="400" cy="70" r="1.2" fill="#182040" />

        {/* Warm golden illuminated windows */}
        <g fill="#F5D076">
          {/* Left cluster */}
          <rect x="72" y="106" width="4" height="5" rx="0.6" opacity="0.65" />
          <rect x="81" y="106" width="4" height="5" rx="0.6" opacity="0.35" />
          <rect x="72" y="118" width="4" height="5" rx="0.6" opacity="0.45" />
          <rect x="81" y="128" width="4" height="5" rx="0.6" opacity="0.72" />
          <rect x="160" y="96" width="4" height="5" rx="0.6" opacity="0.8" />
          <rect x="169" y="96" width="4" height="5" rx="0.6" opacity="0.42" />
          <rect x="160" y="108" width="4" height="5" rx="0.6" opacity="0.55" />
          <rect x="169" y="120" width="4" height="5" rx="0.6" opacity="0.7" />
          <rect x="220" y="108" width="3.5" height="5" rx="0.6" opacity="0.55" />
          <rect x="229" y="116" width="3.5" height="5" rx="0.6" opacity="0.78" />
          <rect x="285" y="102" width="4" height="5" rx="0.6" opacity="0.6" />
          <rect x="285" y="114" width="4" height="5" rx="0.6" opacity="0.35" />
          <rect x="334" y="108" width="3.5" height="5" rx="0.6" opacity="0.68" />
          <rect x="342" y="118" width="3.5" height="5" rx="0.6" opacity="0.45" />

          {/* Clock tower lit slits */}
          <rect x="394" y="92" width="3" height="10" rx="0.8" opacity="0.55" />
          <rect x="403" y="92" width="3" height="10" rx="0.8" opacity="0.55" />
          <rect x="394" y="112" width="3" height="9" rx="0.8" opacity="0.4" />
          <rect x="403" y="112" width="3" height="9" rx="0.8" opacity="0.4" />

          {/* Right cluster */}
          <rect x="462" y="104" width="4" height="5" rx="0.6" opacity="0.75" />
          <rect x="470" y="114" width="4" height="5" rx="0.6" opacity="0.45" />
          <rect x="522" y="98" width="4" height="5" rx="0.6" opacity="0.65" />
          <rect x="532" y="98" width="4" height="5" rx="0.6" opacity="0.82" />
          <rect x="522" y="110" width="4" height="5" rx="0.6" opacity="0.4" />
          <rect x="532" y="122" width="4" height="5" rx="0.6" opacity="0.6" />
          <rect x="590" y="108" width="4" height="5" rx="0.6" opacity="0.7" />
          <rect x="599" y="118" width="4" height="5" rx="0.6" opacity="0.38" />
          <rect x="654" y="102" width="4" height="5" rx="0.6" opacity="0.8" />
          <rect x="663" y="112" width="4" height="5" rx="0.6" opacity="0.52" />
          <rect x="712" y="112" width="4" height="5" rx="0.6" opacity="0.68" />
          <rect x="722" y="122" width="4" height="5" rx="0.6" opacity="0.42" />
          <rect x="772" y="122" width="3.5" height="5" rx="0.6" opacity="0.62" />
        </g>

        {/* Subtle golden water-edge shimmer at base */}
        <rect x="0" y="170" width="800" height="5" fill="#050814" />
        <line
          x1="0"
          y1="168"
          x2="800"
          y2="168"
          stroke="#F5D076"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
