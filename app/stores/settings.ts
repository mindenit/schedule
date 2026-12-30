import { defineStore, skipHydrate } from "pinia"
import { useStorage, StorageSerializers } from "@vueuse/core"
import { STORAGE_KEYS } from "~/constants/storage"
import { TIMEZONE_LOCAL } from "~/constants/timezones"

export const useSettingsStore = defineStore("settings", () => {
	// useStorage reads from localStorage which is only available on the client.
	// skipHydrate prevents Pinia from serialising these refs into the SSR payload
	// and overwriting the localStorage value on hydration — without it the server's
	// default value (false / true) would clobber what the user had stored.
	// These settings do not affect SSR rendering, so client-only is correct here.
	// The old switch stored "false" for everyone, so only "true" was a real choice.
	const hadSnowOn = import.meta.client && localStorage.getItem(STORAGE_KEYS.snowEffect) === "true"
	const snowMode = skipHydrate(
		useStorage<"auto" | "on" | "off">(STORAGE_KEYS.snowMode, hadSnowOn ? "on" : "auto")
	)
	const snowIntensity = skipHydrate(
		useStorage<"light" | "medium" | "heavy">(STORAGE_KEYS.snowIntensity, "light")
	)
	const snowWind = skipHydrate(
		useStorage<"left" | "none" | "right">(STORAGE_KEYS.snowWind, "none")
	)
	const isSnowPiling = skipHydrate(
		useStorage(STORAGE_KEYS.snowPiles, true, undefined, {
			serializer: StorageSerializers.boolean,
		})
	)
	const isSnowEnabled = computed(
		() => snowMode.value === "on" || (snowMode.value === "auto" && isSnowSeason(new Date()))
	)

	const isUrlSyncEnabled = skipHydrate(
		useStorage(STORAGE_KEYS.urlSync, true, undefined, {
			serializer: StorageSerializers.boolean,
		})
	)

	/**
	 * IANA timezone string or the sentinel "local" (browser default).
	 * Resolved to an actual IANA string at runtime via resolveTimezone().
	 *
	 * useCookie is SSR-safe: the server reads the cookie from the request
	 * headers and renders with the exact same value the client will use,
	 * eliminating hydration mismatches. The client updates the cookie on
	 * change and localStorage is not involved in the SSR path at all.
	 *
	 * skipHydrate: page HTML from the service worker cache may carry an older value.
	 */
	const timezone = skipHydrate(
		useCookie<string>(STORAGE_KEYS.timezone, {
			default: () => TIMEZONE_LOCAL,
			sameSite: "lax",
		})
	)

	// A cookie, so the server renders the chosen layout without a flash.
	const isNewLayout = useCookie<boolean>(STORAGE_KEYS.newLayout, {
		default: () => false,
		sameSite: "lax",
		maxAge: 60 * 60 * 24 * 365,
	})

	return {
		isNewLayout,
		snowMode,
		snowIntensity,
		snowWind,
		isSnowPiling,
		isSnowEnabled,
		isUrlSyncEnabled,
		timezone,
	}
})
