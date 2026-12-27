export interface SkyEvolutionStage {
  tier: 0 | 1 | 2 | 3 | 4;
  name: string;
  tagline: string;
  /** 0..1 continuous progression across the full sky evolution curve. */
  progress: number;
  /** Number of additional wishes needed for the next stage (null when maxed). */
  nextThreshold: number | null;
  nextStageName: string | null;
  wishesToNext: number | null;
  /** Color theme class for the subtle status pill. */
  badgeClass: string;
  accentColor: string;
}

const STAGE_THRESHOLDS: ReadonlyArray<{
  min: number;
  tier: 0 | 1 | 2 | 3 | 4;
  name: string;
  tagline: string;
  badgeClass: string;
  accentColor: string;
}> = [
  {
    min: 0,
    tier: 0,
    name: "Silent Night",
    tagline: "Waiting for the first wish to awaken the sky",
    badgeClass: "border-white/15 bg-[#0a0822]/75 text-[#b8bee0]",
    accentColor: "#94a3b8",
  },
  {
    min: 1,
    tier: 1,
    name: "First Sparks",
    tagline: "The first wishes have lit the horizon",
    badgeClass: "border-[#38bdf8]/35 bg-[#0c1436]/80 text-[#bae6fd]",
    accentColor: "#7dd3fc",
  },
  {
    min: 3,
    tier: 2,
    name: "Rising Glow",
    tagline: "Constellations and aurora ribbons are awakening",
    badgeClass: "border-[#2dd4bf]/40 bg-[#0b1b33]/80 text-[#99f6e4]",
    accentColor: "#2dd4bf",
  },
  {
    min: 7,
    tier: 3,
    name: "Luminous Sky",
    tagline: "A living tapestry of stars & remembered wishes",
    badgeClass: "border-[#c084fc]/45 bg-[#1b0f3b]/82 text-[#e9d5ff]",
    accentColor: "#c084fc",
  },
  {
    min: 15,
    tier: 4,
    name: "Radiant Universe",
    tagline: "Every star and lantern shines for someone who remembered you",
    badgeClass: "border-[#fde68a]/50 bg-[#231910]/65 text-[#fef3c7]",
    accentColor: "#fde68a",
  },
];

/**
 * Purely deterministic evolution state derived from the number of wishes (`rockets.length`).
 * Zero extra Firestore reads required.
 */
export function getSkyEvolution(wishCount: number): SkyEvolutionStage {
  const count = Math.max(0, Math.floor(wishCount));
  let idx = 0;
  for (let i = STAGE_THRESHOLDS.length - 1; i >= 0; i -= 1) {
    if (count >= STAGE_THRESHOLDS[i].min) {
      idx = i;
      break;
    }
  }

  const current = STAGE_THRESHOLDS[idx];
  const next = STAGE_THRESHOLDS[idx + 1] ?? null;

  return {
    tier: current.tier,
    name: current.name,
    tagline: current.tagline,
    progress: Math.min(1, count / 16),
    nextThreshold: next ? next.min : null,
    nextStageName: next ? next.name : null,
    wishesToNext: next ? Math.max(0, next.min - count) : null,
    badgeClass: current.badgeClass,
    accentColor: current.accentColor,
  };
}
