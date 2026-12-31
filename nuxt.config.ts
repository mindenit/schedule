import tailwindcss from "@tailwindcss/vite"
import pkg from "./package.json" with { type: "json" }

// Generate a short random build ID (4 alphanumeric chars) stamped at build time.
// Used in the health endpoint and diagnostics panel to distinguish deployments
// without needing git or CI environment variables.
function generateBuildId(): string {
	const chars = "abcdefghijklmnopqrstuvwxyz0123456789"
	return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
}

export default defineNuxtConfig({
	compatibilityDate: "2024-11-01",
	devtools: { enabled: true },
	// Prefixed feature subdirs must come before the catch-all ~/components entry.
	components: [
		{ path: "~/components/calendar", prefix: "BigCalendar", pathPrefix: false },
		{ path: "~/components/schedule", prefix: "Schedule", pathPrefix: false },
		{ path: "~/components/filters", prefix: "Filters", pathPrefix: false },
		{ path: "~/components/links", prefix: "Links", pathPrefix: false },
		{ path: "~/components/dash", prefix: "Dash", pathPrefix: false },
		{ path: "~/components/groups", prefix: "Groups", pathPrefix: false },
		{ path: "~/components", pathPrefix: false, extensions: [".vue"] },
	],
	imports: {
		dirs: ["~/types", "~/constants", "~/queries"],
		imports: [{ from: "@mindenit/ui-vue", name: "toast" }],
	},
	runtimeConfig: {
		// Backend URL for the dashboard proxy — server-side only, never exposed to client.
		// Override via NUXT_DASH_API_BASE_URL env var.
		dashApiBaseUrl: "http://localhost:8080",
		// Shared secret forwarded to the backend as x-dash-key.
		// Override via NUXT_DASH_API_KEY env var.
		dashApiKey: "change_me_to_a_strong_random_secret",
		// HTTP Basic Auth for the /dash page — browser prompt.
		// Override via NUXT_DASH_USER / NUXT_DASH_PASSWORD env vars.
		dashUser: "admin",
		dashPassword: "",
		// Mindenit user ids, comma-separated, that open /dash without the password.
		// Override via NUXT_ADMIN_IDS.
		adminIds: "",
		// Where the `/ingest` relay sends analytics. Override via NUXT_RYBBIT_URL.
		rybbitUrl: "https://analytics.mindenit.org",
		// schedule-api for the `/me-api` relay (account sync). Override via NUXT_API_BASE_URL.
		apiBaseUrl: "http://localhost:8080",
		// Mindenit ID sign-in. Override via NUXT_MINDENIT_ID_*.
		mindenitId: { domain: "", clientId: "", clientSecret: "", redirectURL: "" },
		// Sign-in session (nuxt-auth-utils), sealed with a key derived from NUXT_APP_SECRET.
		session: { maxAge: 60 * 60 * 24 * 30 },
		public: {
			maintenance: false,
			// Bumped on every build — used to bust the IndexedDB query cache on deploy
			buildId: String(Date.now()),
			// App version + random build ID for diagnostics, health endpoint, and bug reports.
			// buildId (below) is a timestamp; buildTag is a short human-readable stamp per deploy.
			appVersion: pkg.version,
			commitSha: generateBuildId(),
			// Rybbit site ID — override via NUXT_PUBLIC_RYBBIT_SITE_ID.
			// When empty, analytics is completely disabled and no script is loaded.
			rybbitSiteId: "",
		},
	},
	modules: [
		"@nuxt/eslint",
		"@nuxt/icon",
		"@nuxt/scripts",
		"@nuxtjs/color-mode",
		"@mindenit/ui-nuxt",
		"@vueuse/nuxt",
		"@pinia/nuxt",
		"@nuxt/fonts",
		"@nuxtjs/seo",
		"nuxt-auth-utils",
		"@yuta-inoue-ph/nuxt-vcalendar",
		// @nuxt/hints installs PerformanceObservers and an overlay in the browser.
		// Limit to dev so production builds do not carry the runtime overhead.
		...(process.env.NODE_ENV !== "production" ? ["@nuxt/hints" as const] : []),
		...(process.env.NODE_ENV !== "production" ? ["@nuxt/a11y" as const] : []),
	],
	css: ["~/assets/css/tailwind.css"],
	vite: {
		plugins: [tailwindcss()],
		// Pre-bundle motion-v so Vite doesn't invalidate the chunk mid-session
		// when dep-optimisation re-runs. Without this, navigating to a page that
		// imports motion-v after a hot-reload causes a "error loading dynamically
		// imported module" 500 in dev because the old ?v= hash is gone.
		optimizeDeps: {
			include: [
				"@mindenit/nurekit",
				"@tanstack/query-persist-client-core",
				"@tanstack/vue-query",
				"@unhead/schema-org/vue",
				"date-fns",
				"date-fns-tz",
				"date-fns/locale",
				"idb-keyval",
				"motion-v",
				"reka-ui",
				"v-calendar",
			],
		},
	},
	icon: {
		// Move off the default /api/_nuxt_icon path so the service worker can
		// distinguish Nuxt icon requests from the backend API at /api/* and apply
		// different caching strategies to each.
		localApiEndpoint: "/_icons",
		// All 61 used icons are in the client bundle (27 KB) — no need to also
		// bundle full collection JSONs (14 MB) into the Nitro server for SSR.
		// ponytail: icons render client-side after hydration; add serverBundle
		// if SSR icon rendering becomes a measurable CLS issue.
		serverBundle: false,
		clientBundle: {
			// Scan .ts too — SCHEDULE_ICONS in app/constants/schedule.ts has
			// ph:buildings and ph:chalkboard-teacher as string literals.
			scan: { globInclude: ["app/**/*.{vue,ts}"] },
		},
	},
	mindenitUi: {
		locale: "uk",
	},
	// client-only: the service worker caches page HTML, so it must not contain user data.
	auth: { loadStrategy: "client-only" },
	// dataValue: "theme" (data-theme on <html>) comes from @mindenit/ui-nuxt; its head script reads these two.
	// storage and storageKey are pinned: the module's defaults would drop saved preferences.
	colorMode: {
		preference: "system",
		fallback: "light",
		storage: "localStorage",
		storageKey: "nuxt-color-mode",
	},
	// Site identity — values mirrored in app/constants/seo.ts (auto-imported in app code)
	site: {
		url: "https://sh.mindenit.org",
		name: "Mindenit Schedule",
		description:
			"Розклад ХНУРЕ в зручному календарі: пари груп і викладачів по днях, тижнях і місяцях. Працює на телефоні, є застосунок для Android.",
		defaultLocale: "uk",
		trailingSlash: false,
		indexable: true,
		debug: import.meta.dev,
	},
	// routeRules-based robots/sitemap control (server-level, no per-page useSeoMeta needed)
	routeRules: {
		"/blocked": { robots: false, sitemap: false },
		"/maintenance": { robots: false, sitemap: false },
		"/share/**": { robots: false, sitemap: false },
		// Service worker must never be cached by a CDN or proxy — browsers already
		// check the SW byte-for-byte on every page load, but a stale cached response
		// would prevent the browser from seeing an updated worker.
		"/sw.js": { headers: { "cache-control": "no-cache, no-store, must-revalidate" } },
		// Dashboard — internal ops page, no robots, no SSR, no caching.
		"/dash": { robots: false, sitemap: false, ssr: false },
		// Proxy route for dashboard API — same auth boundary as /dash.
		"/dash-api/**": { robots: false },
		// Mindenit ID sign-in and the relay to the user's synced documents.
		"/auth/**": { robots: false },
		"/me-api/**": { robots: false, headers: { "cache-control": "no-store" } },
	},
	robots: {
		sitemap: "/sitemap.xml",
	},
	sitemap: {
		exclude: ["/blocked", "/maintenance", "/share/**"],
		sources: ["/sitemap-urls"],
	},
	seo: {
		redirectToCanonicalSiteUrl: true,
		fallbackTitle: true,
		automaticDefaults: true,
		meta: {
			titleTemplate: "%s | Mindenit Schedule",
			description:
				"Розклад ХНУРЕ в зручному календарі: пари груп і викладачів по днях, тижнях і місяцях. Працює на телефоні, є застосунок для Android.",
			ogType: "website",
			ogLocale: "uk_UA",
			ogSiteName: "Mindenit Schedule",
			twitterCard: "summary_large_image",
			applicationName: "Mindenit Schedule",
			themeColor: [
				{ content: "#f3f2ef", media: "(prefers-color-scheme: light)" },
				{ content: "#1c1b1e", media: "(prefers-color-scheme: dark)" },
			],
		},
	},
	fonts: {
		families: [
			{
				// OG images only: Satori cannot read the variable woff2 the kit ships for the site.
				name: "Fixel OG", // not "Fixel Text": the kit stack would load these on the site
				provider: "local", // public/fonts
				weights: [400, 600, 700],
				styles: ["normal"],
				global: true,
				preload: false,
			},
			{
				name: "JetBrains Mono", // --font-mono of the kit
				provider: "google",
				weights: ["400 700"],
				subsets: ["latin", "cyrillic"],
				global: true,
			},
		],
	},
	// Schema.org identity — values mirrored in app/constants/seo.ts
	// Note: org URL (mindenit.org) differs from site URL (sh.mindenit.org)
	// Note: logo uses team logo (mindenit-logo.webp), NOT the schedule product logo (logo.svg)
	schemaOrg: {
		identity: {
			type: "Organization",
			name: "Mindenit",
			slogan: "Інноваційні Програмні Рішення",
			url: "https://mindenit.org",
			logo: {
				url: "/mindenit-logo.webp",
				width: 320,
				height: 320,
			},
			description:
				"Цифрова студія повного циклу. Веб-розробка, мобільні застосунки та custom software " +
				"для бізнесу з гарантією результату. Офіційний партнер НУРЕ.",
			foundingDate: "2023",
			email: "ketronix@gmail.com",
			sameAs: [
				"https://github.com/mindenit",
				"https://t.me/mindenit",
				"https://discord.gg/ahKR75hU9h",
			],
			contactPoint: {
				contactType: "customer support",
				url: "https://t.me/mindenit",
				email: "ketronix@gmail.com",
			},
		},
	},
	ogImage: {
		defaults: {
			width: 1200,
			height: 630,
			cacheMaxAgeSeconds: 60 * 60 * 24 * 7,
		},
		fontSubsets: ["latin", "cyrillic"],
	},
})
