import assert from "node:assert/strict";
import test from "node:test";
import { detectInAppBrowser, getInAppBrowserLabel } from "../src/lib/inAppBrowser.ts";

test("detectInAppBrowser detects Instagram in-app browsers on iOS and Android", () => {
  assert.equal(
    detectInAppBrowser(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21E219 Instagram 324.0.0.21.114"
    ),
    "instagram"
  );
  assert.equal(
    detectInAppBrowser(
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/123.0.6312.99 Mobile Safari/537.36 Instagram 324.0.0.34.109 Android"
    ),
    "instagram"
  );
  assert.equal(getInAppBrowserLabel("instagram"), "Instagram");
});

test("detectInAppBrowser detects Facebook in-app browsers on iOS and Android", () => {
  assert.equal(
    detectInAppBrowser(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21E219 [FBAN/FBIOS;FBAV/458.0.0.38.107;FBBV/582394]"
    ),
    "facebook"
  );
  assert.equal(
    detectInAppBrowser(
      "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/123.0.6312.99 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/458.0.0.44.108;]"
    ),
    "facebook"
  );
  assert.equal(getInAppBrowserLabel("facebook"), "Facebook");
});

test("detectInAppBrowser returns null for normal browsers", () => {
  const normalAgents = [
    "",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  ];
  for (const ua of normalAgents) {
    assert.equal(detectInAppBrowser(ua), null, `Unexpected match for UA: ${ua}`);
  }
});
