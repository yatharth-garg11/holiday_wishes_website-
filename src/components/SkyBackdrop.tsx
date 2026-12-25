import React from "react";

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
  gold?: boolean;
}> = [
  { x: 6, y: 8, r: 1.2, o: 0.85, dur: 3.8, delay: 0.2 },
  { x: 14, y: 15, r: 0.9, o: 0.55, dur: 4.5, delay: 1.1 },
  { x: 22, y: 6, r: 1.4, o: 0.9, dur: 5.1, delay: 0.4, gold: true },
  { x: 31, y: 18, r: 0.8, o: 0.5, dur: 3.9, delay: 2.0 },
  { x: 39, y: 9, r: 1.1, o: 0.75, dur: 4.8, delay: 0.7 },
  { x: 48, y: 5, r: 1.3, o: 0.82, dur: 4.2, delay: 1.5, gold: true },
  { x: 56, y: 14, r: 0.9, o: 0.58, dur: 3.6, delay: 2.4 },
  { x: 64, y: 7, r: 1.2, o: 0.8, dur: 5.4, delay: 0.9 },
  { x: 73, y: 16, r: 0.95, o: 0.65, dur: 4.1, delay: 1.8 },
  { x: 82, y: 6, r: 1.5, o: 0.9, dur: 4.7, delay: 0.3, gold: true },
  { x: 91, y: 13, r: 1.0, o: 0.7, dur: 3.7, delay: 2.1 },
  { x: 95, y: 24, r: 0.85, o: 0.55, dur: 5.0, delay: 1.3 },
  { x: 9, y: 27, r: 0.9, o: 0.62, dur: 4.4, delay: 0.6 },
  { x: 18, y: 34, r: 1.25, o: 0.72, dur: 5.2, delay: 1.9, gold: true },
  { x: 28, y: 26, r: 0.75, o: 0.45, dur: 3.5, delay: 0.1 },
  { x: 36, y: 37, r: 0.9, o: 0.52, dur: 4.6, delay: 2.5 },
  { x: 45, y: 22, r: 0.8, o: 0.5, dur: 4.0, delay: 0.8 },
  { x: 53, y: 31, r: 1.15, o: 0.7, dur: 4.9, delay: 1.7 },
  { x: 62, y: 24, r: 0.85, o: 0.48, dur: 3.8, delay: 2.8 },
  { x: 70, y: 35, r: 1.3, o: 0.8, dur: 5.3, delay: 0.5, gold: true },
  { x: 79, y: 29, r: 0.8, o: 0.52, dur: 4.3, delay: 1.4 },
  { x: 88, y: 34, r: 1.1, o: 0.68, dur: 3.9, delay: 2.2 },
  { x: 4, y: 46, r: 0.85, o: 0.48, dur: 4.7, delay: 0.9 },
  { x: 15, y: 52, r: 1.0, o: 0.55, dur: 5.0, delay: 1.6 },
  { x: 26, y: 48, r: 0.75, o: 0.4, dur: 3.7, delay: 2.6 },
  { x: 35, y: 56, r: 1.1, o: 0.6, dur: 4.4, delay: 0.3 },
  { x: 47, y: 44, r: 0.85, o: 0.5, dur: 5.1, delay: 1.2 },
  { x: 58, y: 50, r: 1.0, o: 0.58, dur: 4.0, delay: 2.0, gold: true },
  { x: 68, y: 45, r: 0.75, o: 0.44, dur: 3.6, delay: 0.7 },
  { x: 77, y: 53, r: 0.95, o: 0.55, dur: 4.8, delay: 1.8 },
  { x: 86, y: 48, r: 0.85, o: 0.5, dur: 4.2, delay: 2.3 },
  { x: 94, y: 43, r: 1.15, o: 0.64, dur: 5.4, delay: 0.4 },
  { x: 11, y: 65, r: 0.75, o: 0.35, dur: 4.5, delay: 1.0 },
  { x: 29, y: 64, r: 0.85, o: 0.38, dur: 3.9, delay: 2.1 },
  { x: 49, y: 62, r: 0.8, o: 0.36, dur: 4.6, delay: 0.5 },
  { x: 72, y: 63, r: 0.9, o: 0.4, dur: 5.0, delay: 1.5 },
  { x: 90, y: 61, r: 0.75, o: 0.35, dur: 4.1, delay: 2.7 },
];

interface SkyBackdropProps {
  festiveGlow?: boolean;
}

export function SkyBackdrop({ festiveGlow = false }: SkyBackdropProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Deep navy-to-twilight-horizon vertical sky */}
      <div
        className="absolute inset-0"
        style={{
          background: festiveGlow
            ? "linear-gradient(180deg, #040712 0%, #09122e 32%, #16224f 66%, #312545 88%, #473035 100%)"
            : "linear-gradient(180deg, #040711 0%, #080f27 36%, #111d42 70%, #231e38 90%, #312530 100%)",
        }}
      />

      {/* Ambient zenith moonlight wash */}
      <div
        className="absolute -top-24 left-1/2 h-[380px] w-[620px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{
          background: festiveGlow
            ? "radial-gradient(ellipse at center, rgba(245, 208, 118, 0.24) 0%, rgba(192, 132, 252, 0.08) 45%, transparent 72%)"
            : "radial-gradient(ellipse at center, rgba(114, 152, 224, 0.22) 0%, rgba(245, 208, 118, 0.06) 48%, transparent 74%)",
        }}
      />

      {/* Warm city horizon bounce */}
      <div
        className="absolute bottom-0 left-1/2 h-72 w-[140%] -translate-x-1/2 blur-2xl"
        style={{
          background: festiveGlow
            ? "radial-gradient(ellipse at 50% 100%, rgba(245, 184, 88, 0.28) 0%, rgba(208, 112, 92, 0.1) 42%, transparent 72%)"
            : "radial-gradient(ellipse at 50% 100%, rgba(245, 198, 102, 0.18) 0%, rgba(92, 104, 168, 0.08) 45%, transparent 74%)",
        }}
      />

      {/* Crisp twinkling starfield */}
      <div className="absolute inset-0">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="animate-twinkle absolute rounded-full"
            style={
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: `${s.r * 2}px`,
                height: `${s.r * 2}px`,
                opacity: s.o,
                backgroundColor: s.gold ? "#FBE3A1" : "#E8EEFF",
                boxShadow: s.gold
                  ? "0 0 8px rgba(245, 208, 118, 0.85)"
                  : "0 0 5px rgba(226, 236, 255, 0.55)",
                "--tw-dur": `${s.dur}s`,
                "--tw-delay": `${s.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Subtle crescent moon high on the upper right */}
      <svg
        viewBox="0 0 80 80"
        className="absolute right-6 top-16 h-14 w-14 opacity-70 sm:right-12 sm:top-20 sm:h-16 sm:w-16"
        fill="none"
      >
        <defs>
          <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF0BD" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFF0BD" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="38" fill="url(#moonHalo)" />
        <path
          d="M45 20C36.5 21.8 30.8 29.8 31.6 38.7C32.5 47.4 39.7 54.1 48.5 54.1C51 54.1 53.3 53.6 55.4 52.6C51.6 56.8 46.1 59.5 39.9 59.5C28.4 59.5 19 50.1 19 38.6C19 27.1 28.4 17.7 39.9 17.7C41.7 17.7 43.4 17.9 45 18.4V20Z"
          fill="#FAE8B2"
          fillOpacity="0.88"
        />
      </svg>
    </div>
  );
}
