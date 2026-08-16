# Habiquell Command

Habiquell Command is a private, offline-first mobile command center for daily planning, focused work, progress tracking, reviews, and personal discipline.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/habiquell-command run dev` — run the Expo mobile preview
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

## Where things live

- `artifacts/habiquell-command/app/(tabs)/index.tsx` — mobile command center screens and navigation
- `artifacts/habiquell-command/hooks/useCommandState.tsx` — local persistence, plans, tasks, focus sessions, scoring, reviews, and notifications
- `artifacts/habiquell-command/constants/colors.ts` — Habiquell light and dark palettes
- `artifacts/habiquell-command/assets/images/icon.png` — generated app icon and splash asset

## Architecture decisions

- Core data is persisted locally with AsyncStorage so plans, focus sessions, and reviews remain available offline.
- The app uses a single custom command-center surface with internal Home, Plan, Work, Progress, and Settings modes rather than generic platform tab styling.
- Discipline score is derived from recorded plan, completion, work-start, focus, and review activity; it is never random.
- Local notifications are scheduled through Expo Notifications when the user grants permission; Android battery and exact-delivery behavior is explained in Settings.

## Product

- Home command center with live time, Gregorian/Hijri date, greeting, objective, progress, focus status, and quick actions.
- Planning flow for an objective, notes, priority tasks, and important goals.
- Work mode with a real pause/resume/stop focus timer and persisted completed sessions.
- Progress view with an activity-derived discipline score, streaks, and daily reflection.
- Settings for name, theme, local reminders, work days, and notification permission.

## User preferences

- Private personal app for Abefe Habeeb Afolabi.
- No ads, unnecessary analytics, or fake activity.

## Gotchas

- Expo Notifications must be permission-enabled before the reminder schedule can be applied.
- Android may still apply battery-saving rules to background delivery; the UI states this limitation instead of promising unsupported behavior.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
