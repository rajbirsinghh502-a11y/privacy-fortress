# Privacy Fortress

A stealth private communication mobile app disguised as a full-screen clock. No visible login, no visible buttons — only the owner knows the secret unlock gesture.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Mobile: Expo (React Native) with expo-router

## Where things live

- `artifacts/privacy-fortress/` — Expo mobile app
- `artifacts/privacy-fortress/app/index.tsx` — Clock screen (stealth home)
- `artifacts/privacy-fortress/app/chat.tsx` — Secret P2P chat screen
- `artifacts/privacy-fortress/app/admin/index.tsx` — Admin panel with feature flag management
- `artifacts/privacy-fortress/constants/index.ts` — All app constants (CORNER_SEQUENCE, COLORS, TTL, etc.)
- `artifacts/privacy-fortress/services/firebase.ts` — Firebase singleton (reads EXPO_PUBLIC_FIREBASE_* env vars)
- `artifacts/privacy-fortress/services/database.ts` — expo-sqlite local message store (XOR-obfuscated)
- `artifacts/privacy-fortress/services/featureRegistry.ts` — Firestore feature flag CRUD
- `artifacts/privacy-fortress/hooks/` — All app hooks (clock, biometric, shake, etc.)
- `lib/api-spec/openapi.yaml` — API contract source of truth

## Architecture decisions

- Clock screen shows a purely black screen with no visible affordances — the app's identity is stealth
- Corner tap sequence uses `useRef` (not `useState`) so taps cause zero re-renders on the clock screen
- Messages are XOR-obfuscated in SQLite using message ID as the key — lightweight obfuscation
- Firebase feature flags (feature_registry collection) are resolved in real-time on every device; adding a new flag in admin propagates instantly
- Screen capture prevention and AppState blur overlay combine to hide chat from OS "Recent Apps" thumbnails
- Face guardian is stubbed (vision-camera requires native build); shake panic and manual wipe work in Expo Go

## Product

- **Clock screen** — pure black screen showing only the time; invisible corner tap zones in each corner
- **Unlock flow** — tap TL→BR→TR→BL within 3s each step, then biometric auth
- **P2P Chat** — self-destructing messages (default 60s TTL), peer connect by ID
- **Panic wipe** — shake gesture OR manual button wipes all messages + media instantly
- **Incognito browser** — sandboxed WebView with no cookies, no cache, no history
- **Admin panel** — 6-digit PIN gate, live feature flag management, per-device real-time propagation

## Firebase Setup

Set these environment secrets to enable Firebase features:
- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`

Without Firebase, the app fails open (admin config = enabled, feature flags = hardcoded defaults).

## Gotchas

- Admin PIN is hardcoded as `"000000"` in `constants/index.ts` — **change before production**
- `expo-screen-capture` must NOT be in the `plugins` array in `app.json` (no valid config plugin in Expo 54)
- Packages installed at SDK 56 but Expo 54 is active — version warnings appear but app runs correctly
- PeerJS/WebRTC requires a native build (custom dev client) for actual P2P on device; service is stubbed in Expo Go
- Face guardian is stubbed (react-native-vision-camera not Expo Go compatible)

## Firestore Security Rules (recommended)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /admin_config/{doc} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.token.admin == true;
    }
    match /feature_registry/{doc} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.token.admin == true;
    }
  }
}
```

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
