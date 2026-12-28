export type InAppBrowserKind = "instagram" | "facebook" | null;

/**
 * Lightweight user-agent check strictly for Instagram and Facebook in-app browsers.
 * Returns null for normal browsers such as Chrome, Safari, Firefox, Edge, etc.
 */
export function detectInAppBrowser(userAgent: string): InAppBrowserKind {
  if (!userAgent) return null;
  if (/\bInstagram\b/i.test(userAgent)) return "instagram";
  // Facebook iOS & Android in-app WebView tokens (FBAN, FBAV, FB_IAB, FBIOS, FB4A).
  if (/\b(FBAN|FBAV|FB_IAB|FBIOS|FB4A)\b/i.test(userAgent)) return "facebook";
  return null;
}

export function getInAppBrowserLabel(kind: Exclude<InAppBrowserKind, null>): string {
  return kind === "instagram" ? "Instagram" : "Facebook";
}
