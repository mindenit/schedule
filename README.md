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

Signing in with Mindenit ID (Zitadel) keeps links, saved schedules, time zone and calendar view the same on all devices. Without `NUXT_OAUTH_ZITADEL_CLIENT_ID` the app works signed out and hides the account tab.

- **Reverse proxy.** `nuxt-auth-utils` serves the session at `/api/_auth/session` and has no option to move it. In production `/api/*` goes to schedule-api, so `/api/_auth/*` must be routed to this app first. In Caddy:

  ```caddyfile
  handle /api/_auth/* {
  	reverse_proxy nuxt-app:3000
  }
  handle /api/* {
  	reverse_proxy schedule-api:8080
  }
  ```

  Keep the original `Host` header: `/me-api` compares it with `Origin` on writes.

- **Mindenit ID application.** Web application with a client secret (Basic), PKCE, JWT access tokens and the refresh token grant. Redirect URI: `https://sh.mindenit.org/auth/zitadel`. Post-logout URI: `https://sh.mindenit.org/`.
- **Token audience.** schedule-api expects `mindenit-official` in `aud`. If tokens lack it, add the scope `urn:zitadel:iam:org:project:id:mindenit-official:aud` in `server/routes/auth/zitadel.get.ts` (not verified against production).
- **One instance.** Token refresh is deduplicated in process memory. Several instances would need a shared store.

## Supply-chain security

- Dependencies must come from the registry (`blockExoticSubdeps`).
- Build scripts run only for packages listed under `allowBuilds` in `pnpm-workspace.yaml`. Review a script before adding its package.
- The minimum release age is currently disabled (see the note in `pnpm-workspace.yaml`), so check how old a version is before upgrading to it.

Dependencies are updated by hand with `pnpm deps:check` and `pnpm deps:upgrade`.
