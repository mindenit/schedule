/**
 * Centralized storage key registry.
 *
 * All keys use the `mindenit:` namespace prefix. Keep this file as the single
 * source of truth — never sprinkle raw key strings across stores or middleware.
 *
 * Browsers that previously stored data under the unprefixed legacy keys (e.g.
 * `all-schedules`, `selected-schedule`) will silently re-initialize on first
 * load: we deliberately do not migrate. The deployed Nuxt 3 frontend still
 * owns those keys.
 */
export const STORAGE_KEYS = {
	// Schedule selection
	schedules: "mindenit:schedules",
	selectedSchedule: "mindenit:selected-schedule",

	// Calendar view (cookie — SSR-readable)
	calendarView: "mindenit:calendar-view",

	// Filters (per-schedule). Pass `${scheduleType}-${scheduleId}` as the suffix.
	filters: (scheduleType: string, scheduleId: string | number) =>
		`mindenit:filters:${scheduleType}-${scheduleId}`,

	// Dialog manager bookkeeping
	dialogsShown: "mindenit:dialogs-shown",
	loadCount: "mindenit:load-count",

	// User-added meeting links per subject/event-type
	links: "mindenit:links",

	// Per-feature settings
	// Old on/off key, read once to carry an explicit "on" over to snowMode
	snowEffect: "mindenit:settings:snow-effect",
	snowMode: "mindenit:settings:snow-mode",
	snowIntensity: "mindenit:settings:snow-intensity",
	snowWind: "mindenit:settings:snow-wind",
	snowPiles: "mindenit:settings:snow-piles",
	urlSync: "mindenit:settings:url-sync",
	timezone: "mindenit:settings:timezone",
	// Opt-in redesign (cookie — the server renders the layout)
	newLayout: "mindenit:settings:new-layout",

	// Account sync: { userId, docs: { [kind]: { version, data } } } as last agreed with the server.
	// Kept after sign-out, so that signing in to another account can be told apart.
	syncBase: "mindenit:sync:base",
	// Copy of the synced settings: their cookies end with the browser session.
	syncSettings: "mindenit:sync:settings",

	// Maintenance bypass cookie (set via /maintenance dev access flow)
	devAccess: "mindenit:dev-access",

	// One-time first-visit tracking (set true after first-ever page load)
	firstVisitSeen: "mindenit:first-visit-seen",

	// Analytics opt-out: "declined" turns it off (settings switch).
	analyticsConsent: "mindenit:analytics-consent",
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
