import { getMidnightUtcMs, getNextNewYear } from "./time";
import type { Rocket, Sky, Wish } from "./types";

export const DEMO_SKY_ID = "demo-aurora-2027";
export const DEMO_SKY_CODE = "2027";
export const DEMO_OWNER_UID = "demo-owner-maya";

export function createInitialDemoData(): {
  sky: Sky;
  rockets: Rocket[];
  wishes: Record<string, Wish>;
} {
  const timeZone = "Asia/Kolkata";
  const year = getNextNewYear(timeZone);
  const unlockAtMs = getMidnightUtcMs(year, timeZone);
  const now = Date.now();

  const sky: Sky = {
    id: DEMO_SKY_ID,
    ownerUid: DEMO_OWNER_UID,
    name: "Maya's Rooftop Sky",
    shareCode: DEMO_SKY_CODE,
    timeZone,
    unlockAtMs,
    year,
    createdAtMs: now - 3 * 86_400_000,
    active: true,
    isDemo: true,
  };

  const entries: Array<{
    id: string;
    nickname: string;
    color: Rocket["color"];
    shape: Rocket["shape"];
    hoursAgo: number;
    message: string;
  }> = [
    {
      id: "rk_demo_01",
      nickname: "Aarav",
      color: "gold",
      shape: "chrysanthemum",
      hoursAgo: 2,
      message:
        "May 2027 bring you slow Sunday mornings, bold creative leaps, and that Lisbon trip we keep sketching on napkins. So grateful for you!",
    },
    {
      id: "rk_demo_02",
      nickname: "Priya & Dev",
      color: "crimson",
      shape: "heart",
      hoursAgo: 4,
      message:
        "Sending you a whole sky full of warmth from Bengaluru. Here's to rooftop dinners, louder laughter, and a bright new chapter ahead!",
    },
    {
      id: "rk_demo_03",
      nickname: "Sora",
      color: "cyan",
      shape: "starburst",
      hoursAgo: 5,
      message:
        "Thank you for always checking in during the busiest weeks of the year. Wishing you peaceful nights and exciting surprises in 2027!",
    },
    {
      id: "rk_demo_04",
      nickname: "Mom",
      color: "amber",
      shape: "peony",
      hoursAgo: 8,
      message:
        "So proud of everything you built this year, beta. Stay healthy, rest when you need to, and know we are always cheering for you. Happy New Year!",
    },
    {
      id: "rk_demo_05",
      nickname: "Kabir",
      color: "emerald",
      shape: "willow",
      hoursAgo: 10,
      message:
        "Next year we finally finish that half-marathon (or at least eat the celebratory pancakes after 5km). Cheers to bigger adventures!",
    },
    {
      id: "rk_demo_06",
      nickname: "Elena",
      color: "violet",
      shape: "ring",
      hoursAgo: 12,
      message:
        "From one time zone to another, you make the world feel so small and kind. Wishing you spark, courage, and unforgettable music in 2027.",
    },
    {
      id: "rk_demo_07",
      nickname: "Rohan",
      color: "silver",
      shape: "starburst",
      hoursAgo: 14,
      message:
        "Here's to clean deploys, zero midnight bugs, great coffee, and way more chai breaks in the new year!",
    },
    {
      id: "rk_demo_08",
      nickname: "Naina",
      color: "rose",
      shape: "heart",
      hoursAgo: 16,
      message:
        "You have a rare gift for turning ordinary evenings into favorite memories. May 2027 return all that magic right back to you.",
    },
    {
      id: "rk_demo_09",
      nickname: "Zoya",
      color: "gold",
      shape: "willow",
      hoursAgo: 19,
      message:
        "Manifesting calm minds, full passport pages, and spontaneous road trips for us this year. Happy New Year, friend!",
    },
    {
      id: "rk_demo_10",
      nickname: "Toby",
      color: "cyan",
      shape: "ring",
      hoursAgo: 21,
      message:
        "Still laughing about the monsoon power cut board-game night. Can't wait to see what stories 2027 holds!",
    },
    {
      id: "rk_demo_11",
      nickname: "Ananya",
      color: "violet",
      shape: "chrysanthemum",
      hoursAgo: 24,
      message:
        "May every brave idea you whispered this year bloom louder than you imagined. Happy New Year 2027!",
    },
    {
      id: "rk_demo_12",
      nickname: "Grandpa",
      color: "amber",
      shape: "peony",
      hoursAgo: 28,
      message:
        "Keep your curiosity young and your heart steady. Sending my warmest blessings for a joyful, prosperous year ahead.",
    },
    {
      id: "rk_demo_13",
      nickname: "Meera",
      color: "rose",
      shape: "peony",
      hoursAgo: 32,
      message:
        "Here's to fresh notebooks, good books by the window, and dreams that finally feel within reach. Happy New Year!",
    },
    {
      id: "rk_demo_14",
      nickname: "Ishaan",
      color: "emerald",
      shape: "starburst",
      hoursAgo: 36,
      message:
        "Grateful for your honesty, playlists, and weekend hikes. Let's make 2027 our best chapter yet!",
    },
    {
      id: "rk_demo_15",
      nickname: "Clara",
      color: "silver",
      shape: "willow",
      hoursAgo: 40,
      message:
        "Wishing you shimmering skies, kind strangers, and a year that feels lighter and brighter with every month.",
    },
  ];

  const rockets: Rocket[] = entries.map((entry, idx) => ({
    id: entry.id,
    skyId: DEMO_SKY_ID,
    nickname: entry.nickname,
    color: entry.color,
    shape: entry.shape,
    slotSeed: idx * 7 + 3,
    lit: false,
    litAtMs: null,
    reported: false,
    createdAtMs: now - entry.hoursAgo * 3_600_000,
  }));

  const wishes: Record<string, Wish> = {};
  for (const entry of entries) {
    wishes[entry.id] = {
      id: entry.id,
      message: entry.message,
      ownerUid: DEMO_OWNER_UID,
      unlockAtMs,
      createdAtMs: now - entry.hoursAgo * 3_600_000,
    };
  }

  return { sky, rockets, wishes };
}
