# Mindenit Schedule — Agent Instructions

Repo-specific only. Global rules live in `~/.config/opencode/AGENTS.md`.

---

## Commands

```bash
pnpm dev              # dev server (port 3000)
pnpm build            # production build → .output/
pnpm generate         # static generation
pnpm preview          # preview .output/ on port 3001 (separate origin from dev — prevents SW from leaking into dev mode)

pnpm lint             # eslint (exit 0 on warnings-only)
pnpm lint:fix         # eslint --fix
pnpm prettier         # prettier --check
pnpm prettier:fix     # prettier --write
pnpm format           # prettier:fix + lint:fix

pnpm typecheck        # nuxt typecheck (tsc via tsconfig + .nuxt/tsconfig.json)

pnpm test             # node --test on app/**/*.test.ts (pure logic only, no test framework)

pnpm nuxt prepare     # regenerate .nuxt/ (required before first lint in a fresh clone)

pnpm deps:check       # taze -r  (show outdated deps)
pnpm deps:upgrade     # taze major -r -w + pnpm install
```

**Verification gate:** `pnpm build` + `pnpm lint` + `pnpm typecheck`.  
`postinstall` runs `nuxt prepare` automatically, but re-run it manually after changing `nuxt.config.ts`.  
ESLint extends generated `.nuxt/eslint.config.mjs` — lint fails if `.nuxt/` is missing.  
`preinstall` enforces pnpm via `only-allow pnpm`. Git hooks run through `hk` (`hk.pkl`); setup is in `CONTRIBUTING.md`.

---

## Project layout

Nuxt 4 — all app code lives under `app/` (not project root):

```
app/
  app.vue             # root shell + Toaster
  error.vue           # error boundary (Nuxt error page)
  pages/
    index.vue
    blocked.vue       # intentionally excluded from robots/sitemap
    dash.vue          # CIST sync dashboard, client-only, for admins or basic auth
    maintenance.vue
    share/            # shared schedule routes
  layouts/
    default.vue       # one responsive tree; CSS switches phone/desktop
    without-navbar.vue
    maintenance.vue
  middleware/
    blocked.global.ts      # /blocked route guard
    maintenance.global.ts  # maintenance mode redirect
  components/
    calendar/         # prefix BigCalendar*
    schedule/         # prefix Schedule*
    filters/          # prefix Filters*
    links/            # prefix Links*
    dash/             # prefix Dash*
    new/              # opt-in new design (settings flag isNewLayout)
    settings/         # settings dialog tabs
    *.vue             # unprefixed global components (AppDialog, TheNavbar, etc.)
  composables/        # 16 domain composables (useScheduleQuery, useTimezone, etc.)
  constants/          # auto-imported globally (no import needed in .vue/.ts)
    index.ts          # SHOW_HIRING_BANNER, AUTHORS, SWIPE_* consts
    calendar.ts       # CALENDAR_START_HOUR, VIEW_OPTIONS, STALE_TIME_*, etc.
    dialogs.ts        # dialog IDs / enums
    features.ts       # feature flags
    filters.ts        # filter constants
    schedule.ts       # schedule entity constants
    seo.ts            # site name, description (mirrored from nuxt.config site block)
    shortcuts.ts      # keyboard shortcuts
    storage.ts        # STORAGE_KEYS (localStorage key names)
    timezones.ts      # timezone list
  queries/            # auto-imported globally — TanStack Query queryOptions factories
    _factories.ts     # listOptions(), scheduleOptions(), metadataOptions()
    groups.ts         # groupsOptions, groupScheduleOptions, ...
    teachers.ts       # teachersOptions, teacherScheduleOptions, ...
    auditoriums.ts    # auditoriumsOptions, auditoriumScheduleOptions, ...
  stores/             # Pinia stores
    schedule.ts       # useScheduleStore — saved schedules, selection, ephemeral state
    calendar.ts       # useCalendarStore — selectedDate, currentView, allEvents
    filters.ts        # useFiltersStore — active filter state per schedule
    settings.ts       # useSettingsStore — timezone, snow, URL-sync prefs
    links.ts          # useLinksStore — shared link cache
    sync.ts           # useSyncStore — account sync cycle, sign-out
  types/              # auto-imported globally
    analytics.ts
    calendar.ts       # TCalendarView, TEventType, date/event types
    schedule.ts       # GenericScheduleItem, schedule entity types
  utils/
    index.ts          # barrel; date, download, string and plural helpers
  plugins/
    nurekit.ts        # provides $nurekit — SDK default baseUrl: https://sh.mindenit.org/api
    vue-query.ts      # TanStack Query client + IndexedDB persistence
  assets/css/
    tailwind.css      # single canonical CSS — Tailwind v4 + Mindenit token bridge + lesson type colours
server/
  routes/             # server routes (health, ready, dash-api proxy, ingest relay)
  plugins/            # env-check: required variables in production
```

---

## Auto-imports

Beyond Nuxt's defaults, `nuxt.config` adds:

- **Dirs**: `~/types`, `~/constants`, `~/queries` — everything exported from these is globally available without an import statement.
- **Named**: `toast` (from `@mindenit/ui-vue`).
- **Components**: every `Mi*` export of `@mindenit/ui-vue`, registered by `@mindenit/ui-nuxt`.

---

## Modules

```
@nuxt/scripts             # third-party script loading (third-party script loading; not used for Rybbit)
@nuxt/eslint              # ESLint with generated .nuxt/eslint.config.mjs
@nuxt/icon                # icon component; client bundle (27 KB) holds all 61 used icons inline
@nuxtjs/color-mode        # dark/light/system mode via data-theme on <html>
@mindenit/ui-nuxt         # Mindenit CSS, Ukrainian component strings
@vueuse/nuxt              # VueUse composables auto-imported
@pinia/nuxt               # Pinia state management
@nuxt/fonts               # JetBrains Mono (variable) from Google; Fixel Text from public/fonts for OG images (the site's Fixel ships with @mindenit/ui)
@nuxtjs/seo               # unified SEO: sitemap, robots, schema-org, og-image
@yuta-inoue-ph/nuxt-vcalendar  # v-calendar integration module

# Dev-only (NOT included in production builds):
@nuxt/devtools            # not bundled with Nuxt 4.7+, so it is a devDependency
@nuxt/hints               # browser performance observer overlay
@nuxt/a11y                # accessibility hints overlay
```

`@nuxtjs/seo` bundles: sitemap (`/sitemap.xml`), robots, nuxt-schema-org, og-image (1200×630, 7-day cache). All configured in `nuxt.config`.

### Icon strategy

Phosphor (`ph:*`) is the icon set; `mingcute`, `logos` and `brandico` are for brand marks only. All 61 used icons are inlined in the client JS bundle (27 KB, scan-generated at build time). Rendering order: **client bundle → same-origin `/_icons` server route (SW SWR-cached) → api.iconify.design CDN (online fallback only)**.

`serverBundle: false` — no full collection JSONs in the Nitro server bundle (logos + ph alone would add 12 MB). Icons render client-side after hydration; no SSR flash for these small icons.

**Adding an icon from a new collection:** install its `@iconify-json/<name>` package as a devDep (`pnpm add -D @iconify-json/<name>`) and add the collection name to `icon.serverBundle.collections` in `nuxt.config.ts` only if you want SSR rendering for that collection.

---

## Component system — Mindenit UI

- Components come from `@mindenit/ui-vue`, pinned with `@mindenit/ui` and `@mindenit/ui-nuxt` to one **exact** version. Upgrade the three together and keep the version exact.
- Docs ship in the package: `node_modules/@mindenit/ui/AGENTS.md` and `node_modules/@mindenit/ui/docs/<component>.md`. Read them before using a component.
- `<MiButton>` renders an `<a>` when it has `href`; for a router link use `:as="NuxtLink"` (import it from `#components`).
- `<MiTabs>` keeps every panel mounted. Put `v-if` on the panel content when it fetches or is heavy.
- For an icon in a `<MiDialog>` or `<MiAlertDialog>` title use the `#title` slot (the slot text is the accessible name; the alert dialog still needs the `title` prop). `<MiSheet>` takes only a `title` string.
- Icon-only buttons shown on desktop get a `<MiTooltip>`. For a dialog trigger put it inside the `#trigger` slot. Exception: the `/dash` groups table uses `title`, a run has 1000+ rows.
- `calendar/month/DayCell.vue` has one popover per cell, placed against the clicked badge with `<MiPopoverAnchor :reference>`.
- `SidebarCalendar.vue` wraps **v-calendar** (the kit has no calendar), themed through `--vc-*` variables in that file.

---

## Layout

`layouts/default.vue` renders a single tree, so the navbar and page mount once. Do not add a second tree per breakpoint; switch with `md:` classes. The sidebar is lazy and hydrates only from 768px up, because phones never show it (their drawer has its own copy).

The server cannot read `localStorage` or the viewport. Anything that depends on them must render the server's version until mounted (`useMounted()`), or hydration mismatches.

---

## Styling / theme

- **Tailwind v4** (CSS-first). No `tailwind.config.js`. All theme tokens live in `@theme` / `@theme inline` blocks inside the CSS files.
- **Use the token utilities** from `@mindenit/ui/tailwind.css`: `bg-win`, `bg-card`, `bg-fill-1`, `text-fg-1`, `text-fg-2`, `border-line`, `bg-acc`, `text-acc-text`, `bg-acc-soft`, `text-ok` / `text-warn` / `text-danger`, `rounded-r1`…`r4`, `shadow-el1`…`el3`. They follow the theme, so `dark:` is rarely needed.
- **Single CSS file:** `~/assets/css/tailwind.css`. The only colours of our own are the lesson types (`--event-*`).
- Dark mode: `data-theme="dark"` on `<html>`, set by `@nuxtjs/color-mode`. The preference stays in localStorage under `nuxt-color-mode`; the `@mindenit/ui-nuxt` head script reads the same `colorMode.storage` / `storageKey`. Do not change those two: users would lose their saved theme.
- `.prettierrc`: **tabs**, no semis, double quotes, `printWidth: 100`.

---

## Data layer

### API client — `$nurekit`

Injected by `app/plugins/nurekit.ts`. Uses the SDK default baseUrl (`https://sh.mindenit.org/api`) in both dev and prod — no server-side proxy. Always access via `useNuxtApp().$nurekit` inside query factories.

### Server state — TanStack Vue Query

- Query factories live in `app/queries/` and use `queryOptions()` from `@tanstack/vue-query`.
- Factory helpers in `_factories.ts`: `listOptions()`, `scheduleOptions()`, `metadataOptions()` — shared base for all entity types (groups, teachers, auditoriums).
- Per-query `staleTime` controlled by `STALE_TIME_*` constants from `app/constants/calendar.ts`. Global defaults (fallback): `staleTime: 1h`, `gcTime: 7d`.
- **SSR hydration**: server dehydrates query state into `useState("vue-query")`; client hydrates from it before first render (no loading flash).
- **IndexedDB persistence** (`app/plugins/vue-query.ts`): query cache survives page reloads via `idb-keyval` (`mindenit-schedule` DB, `query-cache` store, `tanstack-query` key). `maxAge` = 7 days. Cache is **automatically busted on every deploy** via `buster: config.public.buildId` (timestamp set at build time in `nuxt.config` `runtimeConfig.public.buildId`).

### Client state — Pinia

| Store | File | Responsibility |
|-------|------|----------------|
| `useScheduleStore` | `stores/schedule.ts` | Saved schedules list, selected schedule, ephemeral (URL-loaded) selection |
| `useCalendarStore` | `stores/calendar.ts` | Selected date, current view (`day`/`week`/`month`/`year`), events cache |
| `useFiltersStore` | `stores/filters.ts` | Active filter state per schedule (lessonTypes, teachers, auditoriums, subjects, groups) |
| `useSettingsStore` | `stores/settings.ts` | Timezone, snow effect toggle, URL-sync preference |
| `useLinksStore` | `stores/links.ts` | Shared link cache and CRUD |
| `useSyncStore` | `stores/sync.ts` | Account sync of links, schedules and settings; sign-out |

All localStorage-backed refs use the **`skipHydrate()` + `useStorage()` pattern** to prevent SSR/client hydration mismatch:

```ts
import { defineStore, skipHydrate } from "pinia"
import { useStorage } from "@vueuse/core"

const myRef = skipHydrate(useStorage(STORAGE_KEYS.myKey, defaultValue))
```

`STORAGE_KEYS` constants live in `app/constants/storage.ts` (auto-imported).

---

### Sign-in and account sync

- `nuxt-auth-utils` holds the Mindenit ID session in a sealed cookie; tokens never reach the browser. `auth.loadStrategy` is `client-only` because `sw.js` caches page HTML.
- The browser talks to `/me-api/*` (`server/routes/me-api/`), which adds the access token and relays to schedule-api `/api/me/*`. Keep its route list narrow.
- `utils/sync-merge.ts` is a pure three-way merge with tests. `mindenit:sync:base` is what the device and the account last agreed on: write it only **after** the data it describes, or the difference reads as a deletion.
- Fields the web app does not know belong to other clients: spread over existing objects when editing links or schedules.

---

## Feature flags & env

| Var / Const | Where | Purpose |
|---|---|---|
| `MAINTENANCE=true` | env | Enables maintenance mode (`runtimeConfig.public.maintenance`) |
| `NUXT_APP_SECRET` | env | **Required in production**, at least 32 characters (signs OG image URLs, seals sign-in sessions). The server refuses to start without it (`server/plugins/env-check.ts`). The old name `NUXT_OG_IMAGE_SECRET` is still accepted. |
| `NUXT_DASH_API_BASE_URL`, `NUXT_DASH_API_KEY`, `NUXT_DASH_USER`, `NUXT_DASH_PASSWORD`, `NUXT_ADMIN_IDS` | env | `/dash` page and its API proxy, see `.env.example` |
| `NUXT_MINDENIT_ID_*`, `NUXT_API_BASE_URL` | env | Mindenit ID sign-in and account sync, see `.env.example`. No client id = account UI hidden. |
| `NUXT_PUBLIC_RYBBIT_SITE_ID` | env | Rybbit site ID. Empty = analytics disabled, no script loaded. |
| `SHOW_HIRING_BANNER` | `constants/index.ts` | Set to `false` to hide hiring banner without deleting code |

**Runtime config public keys** (accessible anywhere as `useRuntimeConfig().public.*`):
- `buildId` — `Date.now()` string stamped at build time; busts IndexedDB query cache on deploy.
- `appVersion` — from `package.json` version field.
- `commitSha` — random 4-char build tag for diagnostics.
- `maintenance` — boolean, toggled by `MAINTENANCE` env.

**Route exclusions** — `/blocked`, `/maintenance`, `/share/**` are excluded from robots and sitemap via `routeRules` in `nuxt.config`. Leave them.

---

## Release workflow

### Branch responsibilities

| Branch | Environment | Purpose |
|--------|-------------|---------|
| `dev` | Staging | Integration branch — all feature work lands here |
| `main` | Production | Release ledger — only receives tagged releases |

### Feature → `dev` (day-to-day)

- Open a PR from your feature/fix branch into `dev`.
- PR title must follow Conventional Commits: `feat(scope): description`, `fix(scope): description`, etc.
- Merge method: **Squash and merge** only.
- Result on `dev`: `feat(notifications): handle all 9 backend types (#179)`

### `dev` → `main` (release)

1. Open a PR from `dev` into `main`.
2. **PR title** (becomes the merge commit title):
   ```
   chore(release): v<major>.<minor>.<patch>
   ```
3. **PR body** — use the release PR template (`.github/PULL_REQUEST_TEMPLATE/release.md`).
   Fill in 3-6 highlight bullets from squashed commits since the last release and the compare URL.
4. Get approval, ensure CI passes.
5. Merge method: **Create a merge commit** only.
6. After merging: create a GitHub Release targeting `main` → tag `v<major>.<minor>.<patch>` → paste the PR body as release notes (or click "Generate release notes").

### Rulesets (configured in GitHub Settings → Rules → Rulesets)

**`main`:**
- Require PR before merging ✅ | Required approvals: 1
- Allowed merge method: **Create a merge commit** only
- Require linear history: ❌ (merge commits are two-parent — must be off)
- Require status checks (CI, build, lint, typecheck) ✅
- Block force pushes ✅ | Restrict deletions ✅

**`dev`:**
- Require PR before merging ✅ | Required approvals: 1
- Allowed merge method: **Squash and merge** only
- Require linear history ✅
- Require status checks ✅
- Block force pushes ✅ | Restrict deletions ✅

**Required repo setting:** Settings → General → Pull Requests → enable
**"Default to PR title and description for merge commit messages"** — makes the PR title/body
auto-populate the merge commit message without extra manual steps.

---

## Analytics

Rybbit, self-hosted at `analytics.mindenit.org`. The `@rybbit/js` SDK (`app/plugins/rybbit.client.ts`) talks only to this origin: `server/routes/ingest/[...path].ts` relays `track` and the tracking config, so ad-blockers leave it alone. Keep the relay's allowlist narrow.

- **Enabled only when** `NUXT_PUBLIC_RYBBIT_SITE_ID` is set.
- **Cookieless**, so there is no consent banner. Users can turn it off in settings (`STORAGE_KEYS.analyticsConsent = "declined"`), effective on the next load.
- **Page views and outbound clicks** are tracked by the script itself.
- **Custom events** go through `useAnalytics().trackEvent(name, properties)`; types are in `app/types/analytics.ts`. Values are sent as strings or numbers.

Do not add a manual `<script>` tag to `app.head`.

---

## Local skills

`.agents/skills/` at repo root contains project-specific agent skills. Load proactively when a task matches:

| Skill | When to load |
|---|---|
| `motion` | Adding animations with `motion-v` |
| `nuxt` | Any Nuxt-specific patterns, SSR, middleware, modules |
| `pinia` | Store definitions, state management |
| `pnpm` | Workspace, dependency management |
| `reka-ui` | Headless component primitives (used inside Mindenit UI) |
| `vue` | Vue 3 Composition API, `script setup`, reactivity |
