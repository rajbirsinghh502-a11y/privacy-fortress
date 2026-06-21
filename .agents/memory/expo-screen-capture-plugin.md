---
name: expo-screen-capture plugin incompatibility
description: expo-screen-capture has no valid app.plugin.js in SDK 56 when running under Expo 54 — adding it to plugins crashes startup.
---

Adding `"expo-screen-capture"` to the `plugins` array in `app.json` causes a fatal PluginError on Expo 54:
> Unable to resolve a valid config plugin for expo-screen-capture

**Why:** The installed version (56.x) does not ship an `app.plugin.js` that is resolvable by Expo 54's config plugin loader. The package exports its runtime JS fine but not a config plugin.

**How to apply:** Always keep `expo-screen-capture` OUT of `app.json` plugins. Call `preventScreenCaptureAsync()` / `allowScreenCaptureAsync()` programmatically inside a hook at runtime instead.
