---
name: Privacy Fortress architecture decisions
description: Key non-obvious decisions for the stealth clock / P2P chat app.
---

**Corner tap sequence:** Uses `useRef` NOT `useState` in `useCornerSequence.ts` so taps never trigger re-renders on the clock screen — critical for stealth.

**Firebase fails open:** All Firebase hooks (`useAdminConfig`, `useFeatureRegistry`, `useTimeLockout`, `useDeviceIdentity`) catch errors and fall back to safe defaults so a network issue never blocks the legitimate user.

**PeerJS / WebRTC stub:** `services/peerService.ts` is a stub. Actual WebRTC requires `react-native-webrtc` (native module, not Expo Go compatible). The interface is fully typed; swap in real PeerJS when doing a custom dev build.

**Face guardian stub:** `hooks/useFaceGuardian.ts` is a no-op. `react-native-vision-camera` requires a custom native build.

**expo-screen-capture:** Do NOT add to `app.json` plugins (breaks on Expo 54). Use programmatically only.

**Device pairing / stealth mode:** `paired_devices` Firestore collection; each device registers its unique ID. Admin sets `stealthMode: true` → corner tap does nothing (device shows only clock). `forceLocked: true` → app auto-routes back to clock screen in real-time.

**E2E encryption:** AES-256-GCM via Web Crypto API (`crypto.subtle`). Key derived via PBKDF2 from shared passphrase. Encrypted messages prefixed with `ENC:`. Both devices must set the same passphrase manually.

**Admin PIN:** Hardcoded `"000000"` in `constants/index.ts` — must change before production.
