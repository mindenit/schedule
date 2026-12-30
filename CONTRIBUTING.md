# Contributing

## Requirements

- Node 22 (version in `.node-version`)
- pnpm 12 (`corepack enable` or install from https://pnpm.io)

## Setup

```bash
pnpm install   # installs deps + generates .nuxt/
pnpm dev       # dev server at http://localhost:3000
```

## Git hooks

Git hooks run through [hk](https://hk.jdx.dev), configured in `hk.pkl`. [mise](https://mise.jdx.dev) installs it and gitleaks; turn the hooks on once per clone:

```sh
mise trust && mise install
mise x -- hk install --mise
```

In a clone that already had the `simple-git-hooks` hooks, run `rm .git/hooks/pre-commit .git/hooks/commit-msg` first.

- `pre-commit` fixes staged files with ESLint and Prettier, and stops on merge conflict markers, private keys and other secrets ([gitleaks](https://github.com/gitleaks/gitleaks)). Mark a false positive with a `gitleaks:allow` comment on its line.
- `commit-msg` checks the message with commitlint.
- `pre-push` runs `prettier`, `lint` and `typecheck`.

Run the pre-commit checks by hand with `mise x -- hk check` or `mise x -- hk fix`. Skip a hook once with `HK=0 git commit` or `HK=0 git push`.

## Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint (exit 0 on no errors) |
| `pnpm lint:fix` | ESLint auto-fix |
| `pnpm format` | Prettier + ESLint fix |
| `pnpm prettier` | Prettier check (no write) |
| `pnpm deps:check` | Show outdated packages (taze) |
| `pnpm deps:upgrade` | Upgrade to latest + install |

## Branches

- `main` — production
- `dev` — integration branch, PRs target this
- Feature branches: `feat/<name>`, `fix/<name>`, `chore/<name>`

## Commits

This repo follows [Conventional Commits](https://www.conventionalcommits.org/). Enforced via `commitlint` on the `commit-msg` hook.

```
feat(calendar): add year view navigation
fix(filters): clear button resets all active filters
chore: update dependencies
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.

To bypass hooks in emergencies: `git commit --no-verify` (document why in the commit body).

## Code style

- **Formatting**: Prettier (tabs, no semis, double quotes). Runs automatically on staged files via pre-commit hook.
- **Linting**: ESLint with `@nuxt/eslint`. No errors, no warnings before merging.
- **Tailwind**: utility classes with Mindenit tokens (`bg-card`, `text-fg-2`, `rounded-r3`). No inline styles.

## Component system

Use the auto-imported `<Mi*>` components of the Mindenit design system (`@mindenit/ui-vue`). Restyle with token utilities, not by overriding `.mi-*` rules.

For dev tooling and AI assistance conventions, see [`AGENTS.md`](./AGENTS.md).

## Pull requests

- One logical change per PR
- Keep diffs small and reviewable
- `pnpm lint` and `pnpm build` must pass
- Attach screenshots for any UI change
