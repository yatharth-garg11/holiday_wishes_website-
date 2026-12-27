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

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  createdAtMs: number;
  lastLoginAtMs: number;
}

export interface DailyMetricPoint {
  /** YYYY-MM-DD in IST. */
  dateKey: string;
  /** Short readable label e.g. "Dec 27". */
  label: string;
  registrations: number;
  skies: number;
  wishes: number;
}

export type ActivityType = "registration" | "sky" | "wish";

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  title: string;
  subtitle: string;
  timestampMs: number;
  color?: FireworkColor;
}

export interface TopSkySummary {
  id: string;
  name: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail?: string;
  shareCode?: string;
  wishCount: number;
  createdAtMs: number;
}

export interface AdminWishRecord {
  id: string;
  skyId: string;
  skyName: string;
  skyDeleted: boolean;
  shareCode?: string;
  senderNickname: string;
  recipientUid: string;
  recipientName: string;
  recipientEmail?: string;
  message: string;
  color: FireworkColor;
  reported: boolean;
  lit: boolean;
  createdAtMs: number;
}

export interface AdminSummaryStats {
  totalUsers: number;
  totalSkies: number;
  totalWishes: number;
  reportedCount: number;
  usersToday: number;
  skiesToday: number;
  wishesToday: number;
  fetchedAtMs: number;
  fromCache: boolean;
  warnings: string[];
}

export interface AdminSkyRecord {
  id: string;
  name: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail?: string;
  shareCode?: string;
  wishCount: number | null;
  createdAtMs: number;
}

export interface AdminModerationRecord {
  id: string;
  skyId: string;
  skyName: string;
  skyDeleted: boolean;
  shareCode?: string;
  senderNickname: string;
  recipientUid: string;
  recipientName: string;
  recipientEmail?: string;
  color: FireworkColor;
  reported: boolean;
  lit: boolean;
  createdAtMs: number;
  /** Loaded ONLY on-demand when admin explicitly reveals a message. */
  message?: string;
}

export interface PagedResult<T> {
  items: T[];
  hasMore: boolean;
  fetchedAtMs: number;
  fromCache: boolean;
  warning?: string;
}

export interface AdminAnalyticsData {
  dailyMetrics: DailyMetricPoint[];
  fetchedAtMs: number;
  fromCache: boolean;
  warnings: string[];
}

export interface AdminDashboardData {
  totalUsers: number;
  totalSkies: number;
  totalWishes: number;
  reportedCount: number;
  usersToday: number;
  skiesToday: number;
  wishesToday: number;
  dailyMetrics: DailyMetricPoint[];
  recentUsers: Array<UserProfile & { skyCount: number }>;
  recentActivity: ActivityEvent[];
  topSkies: TopSkySummary[];
  wishes: AdminWishRecord[];
  warnings: string[];
  fetchedAtMs: number;
}
