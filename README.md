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

pnpm deps:check     # interactive report of available updates (taze)
pnpm deps:upgrade   # write major updates + reinstall
```

## UI components

Components come from the [Mindenit design system](https://github.com/mindenit/ui) (`@mindenit/ui-vue`). Every `<Mi*>` component is auto-imported; styling uses its Tailwind tokens (`bg-win`, `text-fg-2`, `border-line`, …). Icons are Phosphor (`ph:*`) through `<AppIcon>`.

## Environment

Copy `.env.example` to `.env` for local overrides. Required variables are documented inside the example file.

## Supply-chain security

- Dependencies must come from the registry (`blockExoticSubdeps`).
- Build scripts run only for packages listed under `allowBuilds` in `pnpm-workspace.yaml`. Review a script before adding its package.
- The minimum release age is currently disabled (see the note in `pnpm-workspace.yaml`), so check how old a version is before upgrading to it.

Dependencies are updated by hand with `pnpm deps:check` and `pnpm deps:upgrade`.
