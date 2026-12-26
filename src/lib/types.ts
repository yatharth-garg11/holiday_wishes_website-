export type FireworkColor =
  | "gold"
  | "crimson"
  | "cyan"
  | "emerald"
  | "violet"
  | "rose"
  | "amber"
  | "silver";

export type FireworkShape =
  | "peony"
  | "starburst"
  | "willow"
  | "ring"
  | "heart"
  | "chrysanthemum";

export interface Sky {
  id: string;
  ownerUid: string;
  name: string;
  /** 4-digit numeric code friends can enter on the home page (e.g. "4829"). */
  shareCode?: string;
  timeZone: string;
  /** UTC epoch ms corresponding to Jan 1 00:00:00 in the owner's timeZone. */
  unlockAtMs: number;
  year: number;
  createdAtMs: number;
  active: boolean;
  /** True only for local demo skies backed by browser storage. */
  isDemo?: boolean;
}

/** Public rocket metadata stored separately from the sealed wish text. */
export interface Rocket {
  id: string;
  skyId: string;
  nickname: string;
  color: FireworkColor;
  shape: FireworkShape;
  slotSeed: number;
  lit: boolean;
  litAtMs: number | null;
  reported: boolean;
  createdAtMs: number;
}

/** Private sealed wish document — readable ONLY by owner at/after unlockAt. */
export interface Wish {
  id: string;
  message: string;
  ownerUid: string;
  unlockAtMs: number;
  createdAtMs: number;
}

export interface WishReport {
  id?: string;
  skyId: string;
  rocketId: string;
  ownerUid: string;
  reason: string;
  createdAtMs: number;
  status: "open";
}

export interface CreateWishInput {
  skyId: string;
  nickname: string;
  message: string;
  color: FireworkColor;
  shape: FireworkShape;
  /** Hidden anti-bot honeypot; must remain empty. */
  website?: string;
}

export interface ColorOption {
  id: FireworkColor;
  label: string;
  primary: string;
  secondary: string;
  glow: string;
  rocketBody: string;
}

export interface ShapeOption {
  id: FireworkShape;
  label: string;
  description: string;
}
