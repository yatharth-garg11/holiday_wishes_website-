import React from "react";

interface CitySkylineProps {
  isMidnight?: boolean;
  className?: string;
}

/**
 * Layered cinematic SVG city skyline silhouette with an Art-Deco central clock tower,
 * antenna beacons, electric-blue & violet illuminated windows, and a luminous horizon line.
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
            <stop offset="0%" stopColor="#1b1444" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#09071f" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="skylineFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d0a29" />
            <stop offset="100%" stopColor="#04030c" />
          </linearGradient>
          <radialGradient id="clockGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isMidnight ? "#FFFBEB" : "#E0F2FE"} stopOpacity={isMidnight ? "0.96" : "0.72"} />
            <stop offset="52%" stopColor={isMidnight ? "#F5D076" : "#38BDF8"} stopOpacity={isMidnight ? "0.46" : "0.22"} />
            <stop offset="78%" stopColor="#A855F7" stopOpacity={isMidnight ? "0.2" : "0.1"} />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="horizonGlow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0" />
            <stop offset="28%" stopColor={isMidnight ? "#F5D076" : "#A855F7"} stopOpacity={isMidnight ? "0.62" : "0.45"} />
            <stop offset="50%" stopColor={isMidnight ? "#FEF3C7" : "#38BDF8"} stopOpacity={isMidnight ? "0.88" : "0.7"} />
            <stop offset="72%" stopColor={isMidnight ? "#F5D076" : "#A855F7"} stopOpacity={isMidnight ? "0.62" : "0.45"} />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="snowCapFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.92" />
            <stop offset="65%" stopColor="#CBD5E1" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="snowCapBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Distant softer ridge of towers */}
        <path
          d="M0 175V118H28V98H54V112H78V84H110V108H142V74H172V104H208V88H236V66H268V96H306V80H334V104H360V64H376V46H388V36L400 18L412 36V46H424V64H440V102H468V76H502V98H532V68H564V94H596V82H624V108H656V78H690V102H722V86H758V110H800V175Z"
          fill="url(#skylineBack)"
        />

        {/* Subtle drifted snow caps on distant towers */}
        <g fill="url(#snowCapBack)">
          <rect x="27" y="96.5" width="28" height="3.2" rx="1.6" />
          <rect x="77" y="82.5" width="34" height="3.2" rx="1.6" />
          <rect x="141" y="72.5" width="32" height="3.4" rx="1.7" />
          <rect x="235" y="64.5" width="34" height="3.4" rx="1.7" />
          <rect x="305" y="78.5" width="30" height="3.2" rx="1.6" />
          <rect x="467" y="74.5" width="36" height="3.4" rx="1.7" />
          <rect x="531" y="66.5" width="34" height="3.4" rx="1.7" />
          <rect x="655" y="76.5" width="36" height="3.4" rx="1.7" />
          <rect x="721" y="84.5" width="38" height="3.2" rx="1.6" />
        </g>

        {/* Foreground architectural skyline */}
        <path
          d="M0 175V128H18V116H42V132H64V96H96V124H122V108H154V88H182V122H214V100H244V118H278V92H302V112H328V98H352V120H372V68H382V50H392V40L400 22L408 40V50H418V68H428V120H454V94H482V116H514V86H548V122H580V98H612V114H646V92H676V124H704V102H736V128H764V110H800V175Z"
          fill="url(#skylineFront)"
        />

        {/* Crisp festive snow caps & drifted ledges across foreground rooftops */}
        <g fill="url(#snowCapFront)">
          <rect x="17" y="114.2" width="26" height="4.2" rx="2.1" />
          <path d="M62 96.5Q72 93.2 80 95.6Q90 93.2 98 96.5Q97 99 94 99H66Q63 99 62 96.5Z" />
          <rect x="121" y="106.2" width="34" height="4" rx="2" />
          <path d="M152 88.5Q162 84.8 168 87.2Q176 84.8 184 88.5Q183 91.2 180 91.2H156Q153 91.2 152 88.5Z" />
          <rect x="213" y="98.2" width="32" height="4.2" rx="2.1" />
          <path d="M276 92.5Q286 89.2 290 91.2Q297 89.4 304 92.5Q303 95 300 95H280Q277 95 276 92.5Z" />
          <rect x="327" y="96.2" width="26" height="4" rx="2" />
          {/* Clock tower spire & shoulder snow ledges */}
          <path d="M391 40.5L400 22L409 40.5Q405 42.2 400 41.2Q395 42.2 391 40.5Z" opacity="0.88" />
          <rect x="381" y="48.5" width="12" height="3.4" rx="1.7" />
          <rect x="407" y="48.5" width="12" height="3.4" rx="1.7" />
          <rect x="371" y="66.2" width="12" height="3.8" rx="1.9" />
          <rect x="417" y="66.2" width="12" height="3.8" rx="1.9" />
          {/* Right cluster rooftops */}
          <path d="M452 94.5Q464 90.8 468 93.2Q476 91 484 94.5Q483 97.2 480 97.2H456Q453 97.2 452 94.5Z" />
          <path d="M512 86.5Q524 82.8 531 85.4Q540 82.8 550 86.5Q549 89.4 545 89.4H517Q513 89.4 512 86.5Z" />
          <rect x="579" y="96.2" width="34" height="4" rx="2" />
          <path d="M644 92.5Q656 89 661 91.2Q669 89 678 92.5Q677 95.2 673 95.2H649Q645 95.2 644 92.5Z" />
          <rect x="703" y="100.2" width="34" height="4.2" rx="2.1" />
          <rect x="763" y="108.2" width="38" height="4" rx="2" />
        </g>

        {/* Antenna spires with neon beacons */}
        <rect x="167" y="64" width="1.8" height="24" fill="#231c59" />
        <circle cx="167.9" cy="63" r="2" fill={isMidnight ? "#FDE68A" : "#38BDF8"} fillOpacity="0.92" />
        <rect x="530" y="62" width="1.8" height="24" fill="#231c59" />
        <circle cx="530.9" cy="61" r="2" fill={isMidnight ? "#FDE68A" : "#C084FC"} fillOpacity="0.9" />
        <rect x="660" y="70" width="1.5" height="22" fill="#231c59" />
        <circle cx="660.75" cy="69" r="1.8" fill={isMidnight ? "#FDE68A" : "#38BDF8"} fillOpacity="0.88" />

        {/* Central Art-Deco Clock Tower face */}
        <circle cx="400" cy="70" r="28" fill="url(#clockGlow)" />
        <circle
          cx="400"
          cy="70"
          r="10.5"
          fill={isMidnight ? "#FFFBEB" : "#E0F2FE"}
          fillOpacity={isMidnight ? "0.98" : "0.88"}
          stroke={isMidnight ? "#F5D076" : "#A855F7"}
          strokeWidth="1.6"
        />
        {/* Clock hands — pointing at 12:00 at midnight, 11:58 before */}
        <line x1="400" y1="70" x2="400" y2="62.5" stroke="#0d0a29" strokeWidth="1.5" strokeLinecap="round" />
        <line
          x1="400"
          y1="70"
          x2={isMidnight ? "400" : "396.5"}
          y2={isMidnight ? "61.5" : "63"}
          stroke="#0d0a29"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="400" cy="70" r="1.2" fill="#0d0a29" />

        {/* Electric Blue illuminated windows */}
        <g fill="#38BDF8">
          <rect x="72" y="106" width="4" height="5" rx="0.6" opacity="0.72" />
          <rect x="81" y="128" width="4" height="5" rx="0.6" opacity="0.78" />
          <rect x="160" y="96" width="4" height="5" rx="0.6" opacity="0.85" />
          <rect x="169" y="120" width="4" height="5" rx="0.6" opacity="0.72" />
          <rect x="229" y="116" width="3.5" height="5" rx="0.6" opacity="0.82" />
          <rect x="285" y="102" width="4" height="5" rx="0.6" opacity="0.62" />
          <rect x="334" y="108" width="3.5" height="5" rx="0.6" opacity="0.74" />
          <rect x="394" y="92" width="3" height="10" rx="0.8" opacity="0.7" />
          <rect x="403" y="92" width="3" height="10" rx="0.8" opacity="0.7" />
          <rect x="462" y="104" width="4" height="5" rx="0.6" opacity="0.78" />
          <rect x="532" y="98" width="4" height="5" rx="0.6" opacity="0.88" />
          <rect x="590" y="108" width="4" height="5" rx="0.6" opacity="0.75" />
          <rect x="654" y="102" width="4" height="5" rx="0.6" opacity="0.82" />
          <rect x="712" y="112" width="4" height="5" rx="0.6" opacity="0.7" />
        </g>

        {/* Violet / Purple illuminated windows (warm gold accents at midnight) */}
        <g fill={isMidnight ? "#F5D076" : "#C084FC"}>
          <rect x="81" y="106" width="4" height="5" rx="0.6" opacity="0.48" />
          <rect x="72" y="118" width="4" height="5" rx="0.6" opacity="0.58" />
          <rect x="169" y="96" width="4" height="5" rx="0.6" opacity="0.55" />
          <rect x="160" y="108" width="4" height="5" rx="0.6" opacity="0.65" />
          <rect x="220" y="108" width="3.5" height="5" rx="0.6" opacity="0.6" />
          <rect x="285" y="114" width="4" height="5" rx="0.6" opacity="0.46" />
          <rect x="342" y="118" width="3.5" height="5" rx="0.6" opacity="0.55" />
          <rect x="394" y="112" width="3" height="9" rx="0.8" opacity="0.55" />
          <rect x="403" y="112" width="3" height="9" rx="0.8" opacity="0.55" />
          <rect x="470" y="114" width="4" height="5" rx="0.6" opacity="0.52" />
          <rect x="522" y="98" width="4" height="5" rx="0.6" opacity="0.72" />
          <rect x="522" y="110" width="4" height="5" rx="0.6" opacity="0.5" />
          <rect x="532" y="122" width="4" height="5" rx="0.6" opacity="0.68" />
          <rect x="599" y="118" width="4" height="5" rx="0.6" opacity="0.48" />
          <rect x="663" y="112" width="4" height="5" rx="0.6" opacity="0.62" />
          <rect x="722" y="122" width="4" height="5" rx="0.6" opacity="0.52" />
          <rect x="772" y="122" width="3.5" height="5" rx="0.6" opacity="0.68" />
        </g>

        {/* Luminous electric-purple horizon reflection line */}
        <rect x="0" y="170" width="800" height="5" fill="#04030c" />
        <line
          x1="0"
          y1="168"
          x2="800"
          y2="168"
          stroke="url(#horizonGlow)"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
