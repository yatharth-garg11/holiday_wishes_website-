import type { ColorOption, FireworkColor, FireworkShape, ShapeOption } from "./types";

export const ROCKETS_PER_PAGE = 12;
export const ROCKETS_PER_PAGE_MOBILE = 6;
export const ROCKETS_PER_PAGE_TABLET = 8;
export const MAX_SKY_NAME_LENGTH = 60;
export const MAX_NICKNAME_LENGTH = 30;
export const MAX_WISH_LENGTH = 500;
export const MAX_REPORT_REASON_LENGTH = 300;
export const MAX_ROCKETS_PER_SKY = 240;
export const CLIENT_POST_COOLDOWN_MS = 15_000;
export const WISH_SYNC_INTERVAL_MS = 45_000;
export const WISHES_CLOSED_MESSAGE =
  "Wish submissions are now closed. Happy New Year 2027!";

export const FIREWORK_COLORS: ColorOption[] = [
  {
    id: "gold",
    label: "Champagne Gold",
    primary: "#F6D365",
    secondary: "#FFF3C4",
    glow: "rgba(246, 211, 101, 0.55)",
    rocketBody: "#D4A843",
  },
  {
    id: "crimson",
    label: "Ruby Spark",
    primary: "#FF5E7E",
    secondary: "#FFC2D1",
    glow: "rgba(255, 94, 126, 0.5)",
    rocketBody: "#C93B5C",
  },
  {
    id: "cyan",
    label: "Arctic Star",
    primary: "#5CE1E6",
    secondary: "#CFFAFE",
    glow: "rgba(92, 225, 230, 0.5)",
    rocketBody: "#2596A8",
  },
  {
    id: "emerald",
    label: "Aurora Mint",
    primary: "#4ADE80",
    secondary: "#BBF7D0",
    glow: "rgba(74, 222, 128, 0.48)",
    rocketBody: "#1F9A58",
  },
  {
    id: "violet",
    label: "Twilight Prism",
    primary: "#C084FC",
    secondary: "#EDE9FE",
    glow: "rgba(192, 132, 252, 0.5)",
    rocketBody: "#8049B8",
  },
  {
    id: "rose",
    label: "Velvet Rose",
    primary: "#FB7185",
    secondary: "#FFE4E6",
    glow: "rgba(251, 113, 133, 0.5)",
    rocketBody: "#B8475C",
  },
  {
    id: "amber",
    label: "Lantern Ember",
    primary: "#FB923C",
    secondary: "#FED7AA",
    glow: "rgba(251, 146, 60, 0.5)",
    rocketBody: "#C2601D",
  },
  {
    id: "silver",
    label: "Moonlit Silver",
    primary: "#E2E8F0",
    secondary: "#FFFFFF",
    glow: "rgba(226, 232, 240, 0.52)",
    rocketBody: "#94A3B8",
  },
];

export const COLOR_MAP: Record<FireworkColor, ColorOption> = FIREWORK_COLORS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FireworkColor, ColorOption>
);

export const FIREWORK_SHAPES: ShapeOption[] = [
  { id: "peony", label: "Peony", description: "Classic glowing sphere" },
  { id: "starburst", label: "Starburst", description: "Sharp twinkling rays" },
  { id: "willow", label: "Willow", description: "Soft cascading trails" },
  { id: "ring", label: "Ring", description: "Crisp halo in the sky" },
  { id: "heart", label: "Heart", description: "Warm radiant heart" },
  { id: "chrysanthemum", label: "Bloom", description: "Layered double flare" },
];

export const SHAPE_IDS: FireworkShape[] = FIREWORK_SHAPES.map((s) => s.id);
export const COLOR_IDS: FireworkColor[] = FIREWORK_COLORS.map((c) => c.id);

/**
 * Curated 6-slot coordinates for mobile phones (< 640px).
 * Wide 2-column × 3-row staggered layout ensures lanterns and truncated
 * nickname pills never collide — even during floating sway animations.
 */
export const ROCKET_SLOTS_MOBILE: ReadonlyArray<{
  x: number;
  y: number;
  tilt: number;
  scale: number;
  delay: number;
}> = [
  { x: 25, y: 5, tilt: -4, scale: 0.9, delay: 0.0 },
  { x: 75, y: 9, tilt: 4, scale: 0.9, delay: 0.7 },
  { x: 28, y: 36, tilt: 3, scale: 0.92, delay: 1.4 },
  { x: 74, y: 39, tilt: -4, scale: 0.88, delay: 0.4 },
  { x: 24, y: 67, tilt: -3, scale: 0.9, delay: 1.9 },
  { x: 74, y: 70, tilt: 4, scale: 0.88, delay: 1.1 },
];

/**
 * Curated 8-slot coordinates for tablets (640px–1023px).
 * Balanced 3-2-3 sky arrangement with ample clearance for every pill.
 */
export const ROCKET_SLOTS_TABLET: ReadonlyArray<{
  x: number;
  y: number;
  tilt: number;
  scale: number;
  delay: number;
}> = [
  { x: 18, y: 7, tilt: -4, scale: 0.92, delay: 0.0 },
  { x: 50, y: 4, tilt: 3, scale: 0.98, delay: 0.6 },
  { x: 82, y: 8, tilt: 5, scale: 0.92, delay: 1.3 },
  { x: 32, y: 35, tilt: 4, scale: 0.96, delay: 0.9 },
  { x: 68, y: 34, tilt: -5, scale: 0.96, delay: 1.6 },
  { x: 19, y: 64, tilt: -3, scale: 0.92, delay: 2.1 },
  { x: 50, y: 66, tilt: 4, scale: 0.94, delay: 0.4 },
  { x: 81, y: 63, tilt: -4, scale: 0.92, delay: 1.2 },
];

/**
 * Curated 12-slot sky coordinates (percentage left/top) for desktop (>= 1024px).
 * Keeps rockets clear of the header above and the city skyline below.
 */
export const ROCKET_SLOTS: ReadonlyArray<{
  x: number;
  y: number;
  tilt: number;
  scale: number;
  delay: number;
}> = [
  { x: 18, y: 8, tilt: -5, scale: 0.92, delay: 0 },
  { x: 43, y: 4, tilt: 3, scale: 1.0, delay: 0.6 },
  { x: 67, y: 9, tilt: 6, scale: 0.94, delay: 1.2 },
  { x: 82, y: 20, tilt: -4, scale: 0.88, delay: 1.8 },
  { x: 26, y: 27, tilt: 4, scale: 0.96, delay: 0.9 },
  { x: 54, y: 24, tilt: -6, scale: 1.02, delay: 1.5 },
  { x: 75, y: 39, tilt: 5, scale: 0.93, delay: 0.3 },
  { x: 22, y: 46, tilt: -3, scale: 0.91, delay: 2.1 },
  { x: 46, y: 45, tilt: 6, scale: 0.96, delay: 0.4 },
  { x: 67, y: 58, tilt: -5, scale: 0.94, delay: 1.7 },
  { x: 81, y: 68, tilt: 4, scale: 0.88, delay: 1.0 },
  { x: 27, y: 66, tilt: -4, scale: 0.93, delay: 2.4 },
];

export const POPULAR_TIMEZONES: ReadonlyArray<{ value: string; label: string }> = [
  { value: "Asia/Kolkata", label: "India (IST · UTC+5:30)" },
  { value: "UTC", label: "UTC (GMT)" },
  { value: "Europe/London", label: "London (GMT/BST)" },
  { value: "Europe/Paris", label: "Central Europe (CET)" },
  { value: "Europe/Berlin", label: "Berlin (CET)" },
  { value: "America/New_York", label: "US Eastern (ET)" },
  { value: "America/Chicago", label: "US Central (CT)" },
  { value: "America/Denver", label: "US Mountain (MT)" },
  { value: "America/Los_Angeles", label: "US Pacific (PT)" },
  { value: "America/Toronto", label: "Toronto (ET)" },
  { value: "America/Sao_Paulo", label: "São Paulo (BRT)" },
  { value: "Asia/Dubai", label: "Dubai (GST · UTC+4)" },
  { value: "Asia/Singapore", label: "Singapore (SGT · UTC+8)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST · UTC+9)" },
  { value: "Asia/Seoul", label: "Seoul (KST · UTC+9)" },
  { value: "Australia/Sydney", label: "Sydney (AEDT)" },
  { value: "Pacific/Auckland", label: "Auckland (NZDT)" },
];
