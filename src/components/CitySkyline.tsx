import React, { useId } from "react";

interface CitySkylineProps {
  isMidnight?: boolean;
  className?: string;
}

/**
 * Full-width, unclipped cinematic SVG city skyline with an Art-Deco central clock tower,
 * snow-capped rooftops, antenna beacons, electric-blue & violet illuminated windows, and
 * seamless horizontal wings extending edge-to-edge on wide desktop screens.
 */
export function CitySkyline({ isMidnight = false, className = "" }: CitySkylineProps) {
  const uid = useId().replace(/:/g, "");
  const backGradId = `skylineBack-${uid}`;
  const frontGradId = `skylineFront-${uid}`;
  const clockGlowId = `clockGlow-${uid}`;
  const horizonGlowId = `horizonGlow-${uid}`;
  const wingHorizonLeftId = `wingHorizonL-${uid}`;
  const wingHorizonRightId = `wingHorizonR-${uid}`;
  const snowFrontId = `snowCapFront-${uid}`;
  const snowBackId = `snowCapBack-${uid}`;

  return (
    <div
      className={`pointer-events-none relative w-full shrink-0 select-none overflow-x-clip ${className}`}
      aria-hidden="true"
    >
      {/* Soft atmospheric mist blending the purple sky seamlessly into the city skyline */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-full"
        style={{
          background: isMidnight
            ? "linear-gradient(180deg, rgba(4,3,12,0) 0%, rgba(18,12,42,0.18) 52%, rgba(8,6,22,0.68) 86%, rgba(4,3,12,0.96) 100%)"
            : "linear-gradient(180deg, rgba(4,3,12,0) 0%, rgba(12,9,34,0.18) 52%, rgba(7,5,20,0.65) 86%, rgba(4,3,12,0.96) 100%)",
        }}
      />

      <div className="relative flex w-full items-end justify-center">
        {/* Left seamless wing (visible on screens >= 800px, locked to center height = zero vertical clip) */}
        <svg
          viewBox="0 0 900 175"
          preserveAspectRatio="xMaxYMax slice"
          className="hidden h-[175px] min-w-0 flex-1 min-[800px]:block"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={`${backGradId}L`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b1444" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#09071f" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id={`${frontGradId}L`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d0a29" />
              <stop offset="100%" stopColor="#04030c" />
            </linearGradient>
            <linearGradient id={`${snowFrontId}L`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.88" />
              <stop offset="65%" stopColor="#CBD5E1" stopOpacity="0.66" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id={`${snowBackId}L`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id={wingHorizonLeftId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#A855F7" stopOpacity="0" />
              <stop offset="65%" stopColor={isMidnight ? "#F5D076" : "#A855F7"} stopOpacity="0.12" />
              <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Back ridge meeting center back ridge at (900, 118) */}
          <path
            d="M0 175V126H48V106H88V120H128V96H168V114H208V102H248V122H292V88H330V116H374V98H418V118H462V90H506V112H550V82H588V108H634V94H674V116H714V86H756V110H798V96H836V120H868V108H900V175Z"
            fill={`url(#${backGradId}L)`}
          />
          <g fill={`url(#${snowBackId}L)`}>
            <rect x="127" y="94.5" width="42" height="3" rx="1.5" />
            <rect x="291" y="86.5" width="40" height="3.2" rx="1.6" />
            <rect x="461" y="88.5" width="46" height="3.2" rx="1.6" />
            <rect x="549" y="80.5" width="40" height="3.4" rx="1.7" />
            <rect x="713" y="84.5" width="44" height="3.2" rx="1.6" />
          </g>

          {/* Front skyline meeting center front skyline at (900, 128) */}
          <path
            d="M0 175V134H38V118H72V132H112V104H148V128H190V112H230V130H270V108H308V126H354V98H392V124H436V106H472V128H516V102H554V126H598V96H638V124H682V108H724V126H768V102H808V122H852V114H900V175Z"
            fill={`url(#${frontGradId}L)`}
          />
          <g fill={`url(#${snowFrontId}L)`}>
            <rect x="111" y="102.2" width="38" height="4" rx="2" />
            <rect x="269" y="106.2" width="40" height="3.8" rx="1.9" />
            <path d="M352 98.5Q366 95 373 97Q382 95 394 98.5Q393 101 389 101H356Q353 101 352 98.5Z" />
            <rect x="515" y="100.2" width="40" height="3.8" rx="1.9" />
            <path d="M596 96.5Q610 93 618 95Q628 93 640 96.5Q639 99 635 99H600Q597 99 596 96.5Z" />
            <rect x="767" y="100.2" width="42" height="4" rx="2" />
          </g>

          {/* Subtle windows */}
          <g fill="#38BDF8">
            <rect x="124" y="116" width="4" height="5" rx="0.6" opacity="0.52" />
            <rect x="366" y="108" width="4" height="5" rx="0.6" opacity="0.62" />
            <rect x="528" y="114" width="4" height="5" rx="0.6" opacity="0.58" />
            <rect x="614" y="106" width="4" height="5" rx="0.6" opacity="0.68" />
            <rect x="782" y="112" width="4" height="5" rx="0.6" opacity="0.72" />
            <rect x="866" y="126" width="4" height="5" rx="0.6" opacity="0.64" />
          </g>
          <g fill={isMidnight ? "#F5D076" : "#C084FC"}>
            <rect x="134" y="126" width="4" height="5" rx="0.6" opacity="0.45" />
            <rect x="284" y="118" width="4" height="5" rx="0.6" opacity="0.46" />
            <rect x="376" y="118" width="4" height="5" rx="0.6" opacity="0.5" />
            <rect x="624" y="118" width="4" height="5" rx="0.6" opacity="0.56" />
            <rect x="792" y="124" width="4" height="5" rx="0.6" opacity="0.52" />
            <rect x="876" y="126" width="4" height="5" rx="0.6" opacity="0.48" />
          </g>

          <rect x="0" y="170" width="900" height="5" fill="#04030c" />
          <line x1="0" y1="168" x2="900" y2="168" stroke={`url(#${wingHorizonLeftId})`} strokeWidth="1.5" />
        </svg>

        {/* Hero center skyline (exact original 800×175 artwork, never clipped on any screen width) */}
        <svg
          viewBox="0 0 800 175"
          preserveAspectRatio="xMidYMax meet"
          className="block h-auto w-full max-w-[800px] shrink-0 min-[800px]:h-[175px] min-[800px]:w-[800px]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={backGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b1444" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#09071f" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id={frontGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d0a29" />
              <stop offset="100%" stopColor="#04030c" />
            </linearGradient>
            <radialGradient id={clockGlowId} cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={isMidnight ? "#FFFBEB" : "#E0F2FE"}
                stopOpacity={isMidnight ? "0.96" : "0.72"}
              />
              <stop
                offset="52%"
                stopColor={isMidnight ? "#F5D076" : "#38BDF8"}
                stopOpacity={isMidnight ? "0.46" : "0.22"}
              />
              <stop
                offset="78%"
                stopColor="#A855F7"
                stopOpacity={isMidnight ? "0.2" : "0.1"}
              />
              <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={horizonGlowId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#A855F7" stopOpacity="0" />
              <stop
                offset="28%"
                stopColor={isMidnight ? "#F5D076" : "#A855F7"}
                stopOpacity={isMidnight ? "0.62" : "0.45"}
              />
              <stop
                offset="50%"
                stopColor={isMidnight ? "#FEF3C7" : "#38BDF8"}
                stopOpacity={isMidnight ? "0.88" : "0.7"}
              />
              <stop
                offset="72%"
                stopColor={isMidnight ? "#F5D076" : "#A855F7"}
                stopOpacity={isMidnight ? "0.62" : "0.45"}
              />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={snowFrontId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.92" />
              <stop offset="65%" stopColor="#CBD5E1" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id={snowBackId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.14" />
            </linearGradient>
          </defs>

          {/* Distant softer ridge of towers */}
          <path
            d="M0 175V118H28V98H54V112H78V84H110V108H142V74H172V104H208V88H236V66H268V96H306V80H334V104H360V64H376V46H388V36L400 18L412 36V46H424V64H440V102H468V76H502V98H532V68H564V94H596V82H624V108H656V78H690V102H722V86H758V110H800V175Z"
            fill={`url(#${backGradId})`}
          />

          {/* Subtle drifted snow caps on distant towers */}
          <g fill={`url(#${snowBackId})`}>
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
            fill={`url(#${frontGradId})`}
          />

          {/* Crisp festive snow caps & drifted ledges across foreground rooftops */}
          <g fill={`url(#${snowFrontId})`}>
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
          <circle
            cx="167.9"
            cy="63"
            r="2"
            fill={isMidnight ? "#FDE68A" : "#38BDF8"}
            fillOpacity="0.92"
          />
          <rect x="530" y="62" width="1.8" height="24" fill="#231c59" />
          <circle
            cx="530.9"
            cy="61"
            r="2"
            fill={isMidnight ? "#FDE68A" : "#C084FC"}
            fillOpacity="0.9"
          />
          <rect x="660" y="70" width="1.5" height="22" fill="#231c59" />
          <circle
            cx="660.75"
            cy="69"
            r="1.8"
            fill={isMidnight ? "#FDE68A" : "#38BDF8"}
            fillOpacity="0.88"
          />

          {/* Central Art-Deco Clock Tower face */}
          <circle cx="400" cy="70" r="28" fill={`url(#${clockGlowId})`} />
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
            stroke={`url(#${horizonGlowId})`}
            strokeWidth="1.5"
          />
        </svg>

        {/* Right seamless wing (visible on screens >= 800px, locked to center height = zero vertical clip) */}
        <svg
          viewBox="0 0 900 175"
          preserveAspectRatio="xMinYMax slice"
          className="hidden h-[175px] min-w-0 flex-1 min-[800px]:block"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={`${backGradId}R`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b1444" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#09071f" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id={`${frontGradId}R`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d0a29" />
              <stop offset="100%" stopColor="#04030c" />
            </linearGradient>
            <linearGradient id={`${snowFrontId}R`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.88" />
              <stop offset="65%" stopColor="#CBD5E1" stopOpacity="0.66" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id={`${snowBackId}R`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id={wingHorizonRightId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="35%" stopColor={isMidnight ? "#F5D076" : "#38BDF8"} stopOpacity="0.12" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Back ridge meeting center back ridge at (0, 110) */}
          <path
            d="M0 175V110H40V92H78V114H122V86H164V112H210V94H252V116H296V88H336V110H382V98H422V120H468V84H512V114H554V96H598V118H644V92H686V112H728V100H770V122H816V104H858V120H900V175Z"
            fill={`url(#${backGradId}R)`}
          />
          <g fill={`url(#${snowBackId}R)`}>
            <rect x="121" y="84.5" width="44" height="3.2" rx="1.6" />
            <rect x="295" y="86.5" width="42" height="3.2" rx="1.6" />
            <rect x="467" y="82.5" width="46" height="3.4" rx="1.7" />
            <rect x="643" y="90.5" width="44" height="3.2" rx="1.6" />
          </g>

          {/* Front skyline meeting center front skyline at (0, 110) */}
          <path
            d="M0 175V110H26V124H66V100H108V126H150V96H192V122H234V104H276V128H318V98H358V124H402V106H444V128H488V102H530V124H574V96H614V126H660V108H704V128H748V104H790V126H834V114H900V175Z"
            fill={`url(#${frontGradId}R)`}
          />
          <g fill={`url(#${snowFrontId}R)`}>
            <rect x="-1" y="108.2" width="28" height="4" rx="2" />
            <rect x="65" y="98.2" width="44" height="4" rx="2" />
            <path d="M148 96.5Q164 93 171 95Q182 93 194 96.5Q193 99 189 99H152Q149 99 148 96.5Z" />
            <rect x="317" y="96.2" width="42" height="4" rx="2" />
            <rect x="487" y="100.2" width="44" height="3.8" rx="1.9" />
            <path d="M572 96.5Q588 93 595 95Q606 93 616 96.5Q615 99 611 99H576Q573 99 572 96.5Z" />
            <rect x="747" y="102.2" width="44" height="3.8" rx="1.9" />
          </g>

          {/* Subtle windows */}
          <g fill="#38BDF8">
            <rect x="78" y="110" width="4" height="5" rx="0.6" opacity="0.68" />
            <rect x="164" y="108" width="4" height="5" rx="0.6" opacity="0.72" />
            <rect x="332" y="110" width="4" height="5" rx="0.6" opacity="0.58" />
            <rect x="502" y="114" width="4" height="5" rx="0.6" opacity="0.62" />
            <rect x="588" y="106" width="4" height="5" rx="0.6" opacity="0.66" />
            <rect x="762" y="116" width="4" height="5" rx="0.6" opacity="0.5" />
          </g>
          <g fill={isMidnight ? "#F5D076" : "#C084FC"}>
            <rect x="88" y="120" width="4" height="5" rx="0.6" opacity="0.52" />
            <rect x="174" y="118" width="4" height="5" rx="0.6" opacity="0.56" />
            <rect x="248" y="116" width="4" height="5" rx="0.6" opacity="0.48" />
            <rect x="342" y="122" width="4" height="5" rx="0.6" opacity="0.48" />
            <rect x="598" y="118" width="4" height="5" rx="0.6" opacity="0.54" />
            <rect x="772" y="126" width="4" height="5" rx="0.6" opacity="0.46" />
          </g>

          <rect x="0" y="170" width="900" height="5" fill="#04030c" />
          <line x1="0" y1="168" x2="900" y2="168" stroke={`url(#${wingHorizonRightId})`} strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
}
