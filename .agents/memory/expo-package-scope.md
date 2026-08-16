---
name: Expo package scope
description: Workspace-specific dependency installation behavior for Expo artifacts
---

Install Expo-only dependencies against the mobile artifact package. A generic package-manager install from the monorepo root can be rejected by pnpm's workspace-root guard, while the filtered artifact install updates the correct package and lockfile.

**Why:** The Expo artifact owns its runtime dependencies; putting them at the root makes the app's package contract misleading and can block installation entirely.

**How to apply:** Use the artifact package filter when adding an Expo dependency, then run that artifact's typecheck before restarting its managed workflow.