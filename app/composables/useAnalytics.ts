import type { AnalyticsEvents } from "~/types/analytics"

// window.rybbit is already typed by @nuxt/scripts.
type Properties = Record<string, string | number>

const queue: [string, Properties?][] = []

function flush() {
	if (!window.rybbit) return false
	for (const [name, properties] of queue.splice(0)) window.rybbit.event(name, properties)
	return true
}

// Inserted by hand: the script `useScript` of Nuxt Scripts never got into the page from here.
function loadScript(siteId: string) {
	if (document.getElementById("rybbit")) return
	const script = document.createElement("script")
	script.id = "rybbit"
	script.async = true
	script.src = `https://analytics.mindenit.org/api/script.js?siteId=${siteId}`
	script.onload = () => {
		// It fetches its config before it defines window.rybbit.
		let attempts = 50
		const timer = setInterval(() => {
			if (flush() || --attempts === 0) clearInterval(timer)
		}, 200)
	}
	document.head.append(script)
}

/**
 * Custom events through Rybbit (self-hosted, cookieless). Page views, outbound
 * links and route changes are tracked by its script on its own.
 *
 * Nothing is loaded when NUXT_PUBLIC_RYBBIT_SITE_ID is empty.
 */
export function useAnalytics() {
	const siteId = useRuntimeConfig().public.rybbitSiteId

	// Client only: the server cannot see the opt-out. "declined" comes from the settings
	// switch, or from the consent banner this app used to show.
	const isEnabled =
		import.meta.client &&
		!!siteId &&
		localStorage.getItem(STORAGE_KEYS.analyticsConsent) !== "declined"

	if (isEnabled) loadScript(String(siteId))

	function trackEventImpl<K extends keyof AnalyticsEvents>(
		name: AnalyticsEvents[K] extends never ? K : never
	): void

	function trackEventImpl<K extends keyof AnalyticsEvents>(
		name: AnalyticsEvents[K] extends never ? never : K,
		properties: AnalyticsEvents[K]
	): void

	function trackEventImpl(name: string, properties?: Record<string, unknown>) {
		// Read again, so that switching analytics off stops events at once.
		if (!isEnabled || localStorage.getItem(STORAGE_KEYS.analyticsConsent) === "declined") return
		// Rybbit takes strings and numbers only.
		const flat =
			properties &&
			Object.fromEntries(
				Object.entries(properties).map(([key, value]) => [
					key,
					typeof value === "number" ? value : String(value),
				])
			)
		try {
			queue.push([name, flat])
			flush()
		} catch {
			// Analytics errors must never affect app behaviour
		}
	}

	return { trackEvent: trackEventImpl }
}
