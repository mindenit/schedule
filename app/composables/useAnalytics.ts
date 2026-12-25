import type { AnalyticsEvents } from "~/types/analytics"

/**
 * Type-safe custom events. Sending, and page views, are handled by `plugins/rybbit.client.ts`.
 */
export function useAnalytics() {
	const { $track } = useNuxtApp()

	function trackEventImpl<K extends keyof AnalyticsEvents>(
		name: AnalyticsEvents[K] extends never ? K : never
	): void

	function trackEventImpl<K extends keyof AnalyticsEvents>(
		name: AnalyticsEvents[K] extends never ? never : K,
		properties: AnalyticsEvents[K]
	): void

	function trackEventImpl(name: string, properties?: Record<string, unknown>) {
		if (!import.meta.client) return
		// Rybbit takes strings and numbers only.
		const flat =
			properties &&
			Object.fromEntries(
				Object.entries(properties).map(([key, value]) => [
					key,
					typeof value === "number" ? value : String(value),
				])
			)
		$track(name, flat)
	}

	return { trackEvent: trackEventImpl }
}
