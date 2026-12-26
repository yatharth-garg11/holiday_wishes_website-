import { z } from "zod";
import {
  COLOR_IDS,
  MAX_NICKNAME_LENGTH,
  MAX_REPORT_REASON_LENGTH,
  MAX_SKY_NAME_LENGTH,
  MAX_WISH_LENGTH,
  SHAPE_IDS,
} from "./constants";
import { isValidTimeZone } from "./time";

const cleanText = (value: string) =>
  value
    // Strip control characters except newlines/tabs for multi-line wishes.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();

export const skyNameSchema = z
  .string()
  .transform((v) => cleanText(v).replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(2, "Please enter a sky name (at least 2 characters).")
      .max(MAX_SKY_NAME_LENGTH, `Keep it under ${MAX_SKY_NAME_LENGTH} characters.`)
  );

export const createSkySchema = z.object({
  name: skyNameSchema,
  timeZone: z.string().refine(isValidTimeZone, "Please select a valid time zone."),
});

export const skyIdSchema = z
  .string()
  .min(8, "Invalid sky link.")
  .max(64, "Invalid sky link.")
  .regex(/^[A-Za-z0-9_-]+$/, "Invalid sky link.");

export const skyCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Please enter a 4-digit sky code.");

export const createWishSchema = z.object({
  skyId: skyIdSchema,
  nickname: z
    .string()
    .transform((v) => cleanText(v).replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(1, "Please add your nickname.")
        .max(MAX_NICKNAME_LENGTH, `Nickname max is ${MAX_NICKNAME_LENGTH} characters.`)
    ),
  message: z
    .string()
    .transform((v) => cleanText(v).replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n"))
    .pipe(
      z
        .string()
        .min(1, "Write a wish before sending it up.")
        .max(MAX_WISH_LENGTH, `Wishes can be up to ${MAX_WISH_LENGTH} characters.`)
    ),
  color: z.enum(COLOR_IDS as [string, ...string[]]),
  shape: z.enum(SHAPE_IDS as [string, ...string[]]),
  website: z.string().max(0, "Submission rejected.").optional().or(z.literal("")),
});

export const reportWishSchema = z.object({
  reason: z
    .string()
    .transform((v) => cleanText(v))
    .pipe(
      z
        .string()
        .min(3, "Please share a brief reason for reporting.")
        .max(MAX_REPORT_REASON_LENGTH, `Max ${MAX_REPORT_REASON_LENGTH} characters.`)
    ),
});

/**
 * Generates an unguessable 160-bit base64url token (~27 chars) for unique sky links.
 * Uses Web Crypto API so it works in both browser and Node.js runtimes.
 */
export function generateSkyId(): string {
  const bytes = new Uint8Array(20);
  globalThis.crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function generateRocketId(): string {
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return "rk_" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Generates a random 4-digit numeric sky code between 1000 and 9999
 * using Web Crypto API so codes are evenly distributed and easy to share aloud.
 */
export function generateSkyCode(): string {
  const arr = new Uint32Array(1);
  globalThis.crypto.getRandomValues(arr);
  const num = 1000 + (arr[0] % 9000);
  return String(num);
}
