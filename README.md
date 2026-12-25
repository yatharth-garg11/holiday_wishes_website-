# Midnight Wishes

A mobile-first New Year's Eve greetings web app built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Firebase (Auth + Firestore)**.

Friends send colorful, custom-shaped firework wishes into your personal night sky. Every wish stays sealed on the server until **January 1 at 12:00 AM in your time zone**, when you tap each rocket to burst it into a firework and read the message.

---

## Features & Stages

1. **Stage 1 — Festive UI & Demo Mode (Works out of the box)**
   - Deep navy gradient sky, twinkling starfield, original Art-Deco city skyline SVG with clock tower, champagne-gold accents.
   - Smooth HTML5 Canvas firework burst engine supporting **8 colors × 6 shapes** (`peony`, `starburst`, `willow`, `ring`, `heart`, `chrysanthemum`).
   - Up to **12 rockets per screen** with pagination arrows, dots, and keyboard arrow support.
   - Respects `prefers-reduced-motion`.
   - Built-in Demo Sky (`/s/demo-aurora-2027`) with **15 sample rockets** across 2 pages and a compact Demo toolbar to toggle **Visitor / Owner** and **Before 12am / Midnight**.

2. **Stage 2 — Firebase Auth & Firestore**
   - Google Sign-In for sky owners (`/dashboard`).
   - Visitors post wishes **without creating an account**.
   - Cryptographically random 160-bit base64url share links with Copy, WhatsApp share, and Web Share API buttons.

3. **Stage 3 — Server-Enforced Midnight Seal & Security**
   - Public rocket appearance (`skies/{skyId}/rockets/{rocketId}`) is stored **separately** from private wish text (`skies/{skyId}/wishes/{rocketId}`).
   - `firestore.rules` enforces `request.time >= resource.data.unlockAt` and `request.auth.uid == resource.data.ownerUid` on the server.
   - Owners **cannot** modify `unlockAt`, `timeZone`, `year`, or `ownerUid` after creating a sky.
   - Wishes are immutable once created (`allow update: if false`).
   - Input validation via **Zod** + **Firestore Rules** (500-char wish cap, 30-char nickname cap, strict color/shape enums).
   - Rate limiting via `POST /api/wishes` (per-IP & per-sky sliding windows + hidden honeypot field) and a 15s client cooldown.
   - Owners can **delete** or **report** wishes before or after midnight.
   - Privacy Policy page at `/privacy`.

4. **Stage 4 — Deployment**
   - Ready for **Vercel** or **Firebase App Hosting** + `firebase deploy --only firestore:rules,firestore:indexes`.

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`:
- `/` — Landing page
- `/s/demo-aurora-2027` — Live Demo Sky (no Firebase keys required!)
- `/dashboard` — Owner dashboard (switches automatically from Demo info to live Google Sign-In once `.env.local` is configured)
- `/privacy` — Privacy Policy

### Run Checks

```bash
npm run lint
npm run build
node --test tests/rules-static.test.mjs
```

---

## Connecting Firebase (Stages 2 & 3)

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Google**.
   - Add your local/prod domains under **Authorized domains**.
3. Create a **Cloud Firestore** database (Production mode).
4. Copy `.env.example` to `.env.local` and fill in your Firebase Web App config:
   ```bash
   cp .env.example .env.local
   ```
5. Deploy the Firestore security rules & indexes:
   ```bash
   firebase login
   firebase use <your-project-id>
   firebase deploy --only firestore:rules,firestore:indexes
   ```

> **Note on Emulator testing:** Firebase Firestore Emulator requires **Java 11+** (Java 21 recommended for latest `firebase-tools`). Once installed, run `firebase emulators:start` and set `NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true` in `.env.local`.

---

## Deploying to Production (Stage 4)

### Option A: Vercel (Recommended for Next.js)
1. Push this repo to GitHub.
2. Import into Vercel and add all `NEXT_PUBLIC_FIREBASE_*` environment variables from `.env.local`.
3. Add your Vercel domain (`your-app.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains**.
4. Ensure `firestore.rules` and `firestore.indexes.json` are deployed with `firebase deploy --only firestore`.

### Option B: Firebase App Hosting
1. Connect your GitHub repo in **Firebase Console → App Hosting**.
2. Supply the `NEXT_PUBLIC_FIREBASE_*` environment variables in `apphosting.yaml` or the console.
3. Deploy Firestore rules alongside your rollout.

---

## Security Notes

- In-memory rate limiting in `src/app/api/wishes/route.ts` protects single-instance deployments. For high-traffic multi-region launches, back `checkServerWishRateLimit` with **Upstash Redis** or **Firebase App Check**.
- Deleting a sky removes its root `skies/{skyId}` document; for complete cascading cleanup of subcollections, configure the official **Delete User Data** extension or a scheduled Cloud Function.
