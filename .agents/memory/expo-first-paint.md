---
name: Expo first paint
description: Startup behavior for offline-first Expo apps with optional native services
---

The first screen should render from an in-memory initial state immediately. Local persistence hydration and optional native modules such as notifications should run after the UI mounts, with safe fallback behavior when unavailable.

**Why:** Preview and device startup can time out while waiting for storage or optional services, even though the actual screen is healthy.

**How to apply:** Keep hydration behind a persistence-ready flag used only for writes, not rendering. Dynamically import optional native services from the user action or background path that needs them.