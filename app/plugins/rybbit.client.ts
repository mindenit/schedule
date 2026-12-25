type Properties = Record<string, string | number>

// Self-hosted, cookieless analytics through the same-origin `/ingest` relay. The SDK tracks the
// first page view; `useAnalytics` sends the custom events through `$track`.
export default defineNuxtPlugin(() => {
	const siteId = useRuntimeConfig().public.rybbitSiteId
	// "declined" comes from the settings switch, or from the consent banner this app used to show.
	const isOff = () => localStorage.getItem(STORAGE_KEYS.analyticsConsent) === "declined"
	if (!siteId || isOff()) return { provide: { track: (_: string, __?: Properties) => {} } }

	const router = useRouter()

	// Not awaited: the app must not wait for analytics. Events sent meanwhile wait for it here.
	const ready = import("@rybbit/js").then(async ({ default: rybbit }) => {
		// The SDK counts every history write as a page view, and URL sync and dialogs write history
		// all the time. Put the originals back and count a view only when the path changes.
		const { pushState, replaceState } = history
		await rybbit.init({
			analyticsHost: "/ingest",
			siteId: String(siteId),
			// The id in a shared-links address gives access to those links.
			maskPatterns: ["/share/links/*"],
			skipPatterns: ["/dash"],
		})
		Object.assign(history, { pushState, replaceState })
		router.afterEach((to, from) => {
			if (to.path !== from.path && !isOff()) rybbit.pageview()
		})
		return rybbit
	})
	ready.catch(() => {})

	return {
		provide: {
			track: (name: string, properties?: Properties) => {
				// Read again, so that switching analytics off stops events at once.
				if (isOff()) return
				ready.then((rybbit) => rybbit.event(name, properties)).catch(() => {})
			},
		},
	}
})
