# Mindenit Schedule

Web application for viewing university schedules at NURE.

## Requirements

- Node.js 22 (see `.node-version`)
- pnpm 12 (version is pinned in `packageManager` field)

## Setup

```bash
pnpm install
pnpm dev        # dev server on http://localhost:3000
```

## Commands

```bash
pnpm dev            # development server
pnpm build          # production build → .output/
pnpm generate       # static generation
pnpm preview        # preview production build

pnpm lint           # ESLint
pnpm lint:fix       # ESLint with auto-fix
pnpm format         # Prettier + ESLint fix
pnpm test           # unit tests (node --test)

pnpm deps:check     # interactive report of available updates (taze)
pnpm deps:upgrade   # write major updates + reinstall
```

## UI components

Components come from the [Mindenit design system](https://github.com/mindenit/ui) (`@mindenit/ui-vue`). Every `<Mi*>` component is auto-imported; styling uses its Tailwind tokens (`bg-win`, `text-fg-2`, `border-line`, …). Icons are Phosphor (`ph:*`) through `<AppIcon>`.

## Environment

Copy `.env.example` to `.env` for local overrides. Required variables are documented inside the example file.

## Sign-in and sync

Signing in with Mindenit ID keeps links, saved schedules, time zone and calendar view the same on all devices. Without `NUXT_MINDENIT_ID_CLIENT_ID` the app works signed out and hides the account tab.

- **Session address.** `/api/*` belongs to schedule-api, so `patches/` moves the `nuxt-auth-utils` session from `/api/_auth/session` to `/_auth/session`. Redo the patch when upgrading the library.
- **Reverse proxy.** Keep the original `Host` header: `/me-api` compares it with `Origin` on writes.
- **Mindenit ID application.** Web application with a client secret (Basic), PKCE, JWT access tokens and the refresh token grant. Redirect URI: `https://sh.mindenit.org/auth/mindenit`. Post-logout URI: `https://sh.mindenit.org/`.
- **Token audience.** schedule-api expects `mindenit-official` in `aud`, which tokens of official applications carry.
- **One instance.** Token refresh is deduplicated in process memory. Several instances would need a shared store.

## Supply-chain security

- Dependencies must come from the registry (`blockExoticSubdeps`).
- Build scripts run only for packages listed under `allowBuilds` in `pnpm-workspace.yaml`. Review a script before adding its package.
- The minimum release age is currently disabled (see the note in `pnpm-workspace.yaml`), so check how old a version is before upgrading to it.

Dependencies are updated by hand with `pnpm deps:check` and `pnpm deps:upgrade`.
