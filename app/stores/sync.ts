import { defineStore, storeToRefs } from "pinia"
import { until, useEventListener } from "@vueuse/core"
import { isResolvingUrl } from "~/composables/useUrlState"
import { STORAGE_KEYS } from "~/constants/storage"
import {
	DEFAULT_SETTINGS,
	isSame,
	mergeDocument,
	scheduleKey,
	type SyncDocs,
	type SyncKind,
} from "~/utils/sync-merge"

const LOCK = "mindenit:sync"
const KINDS: SyncKind[] = ["links", "schedules", "settings"]
const MAX_ATTEMPTS = 3
const AFTER_CHANGE_MS = 2_000
const RETRY_MS = 60_000
const TIMEOUT_MS = 30_000

type StoredDocs = { [K in SyncKind]?: { version: number; data: SyncDocs[K] } }

/** `mindenit:sync:base`: what this device and the account last agreed on. */
interface Base {
	userId: string
	docs: StoredDocs
}

interface RequestError {
	name?: string
	status?: number
	response?: { headers: Headers }
}

const readStorage = <T>(key: string) => JSON.parse(localStorage.getItem(key) ?? "null") as T | null
const writeBase = (base: Base) => localStorage.setItem(STORAGE_KEYS.syncBase, JSON.stringify(base))

const countLinks = (links: SyncDocs["links"]) =>
	Object.values(links)
		.flatMap(({ events }) => Object.values(events))
		.reduce((sum, list) => sum + list.length, 0)

/**
 * Keeps links, saved schedules and settings the same on all devices of a signed-in user.
 * One cycle: read the account's documents, merge them with this device's, apply, write back.
 */
export const useSyncStore = defineStore("sync", () => {
	const session = useUserSession()
	const linksStore = useLinksStore()
	const scheduleStore = useScheduleStore()
	const { timezone } = storeToRefs(useSettingsStore())
	const calendarStore = useCalendarStore()
	const { viewCookie } = storeToRefs(calendarStore)

	const status = ref<"idle" | "syncing" | "synced" | "delayed" | "unauthorized" | "failed">(
		"idle"
	)
	const lastSyncedAt = ref<Date | null>(null)
	/** Links the server would reject: they stay on this device. */
	const skippedLinks = ref(0)
	/** Nothing syncs until the user answers: the data is of another account, or was erased. */
	const question = ref<"account" | "erased" | null>(null)
	const isQuestionOpen = ref(false)

	let isApplying = false
	let isSigningOut = false
	let timer: ReturnType<typeof setTimeout> | undefined
	let notBefore = 0

	const isCurrent = (userId: string) => !isSigningOut && session.user.value?.id === userId

	function request<T>(
		userId: string,
		method: "GET" | "PUT" | "DELETE",
		path: string,
		body?: object
	) {
		return $fetch<{ data: T }>(`/me-api/${path}` as string, {
			method,
			body,
			// The relay refuses if another tab has signed in as someone else.
			headers: { "x-user-id": userId },
			retry: false,
			timeout: TIMEOUT_MS,
		})
	}

	// ── This device's data ──

	// Read from localStorage, not from the refs: another tab may have just synced, and its base
	// can be visible here before the refs have caught up. That would look like local deletions.
	function readLocal(): SyncDocs {
		const items = readStorage<GenericScheduleItem[]>(STORAGE_KEYS.schedules) ?? []
		const selected = readStorage<GenericScheduleItem>(STORAGE_KEYS.selectedSchedule)
		const isSaved = items.some((item) => scheduleKey(item) === scheduleKey(selected))
		return {
			links: readStorage<SyncDocs["links"]>(STORAGE_KEYS.links) ?? {},
			schedules: {
				items,
				active: !selected
					? null
					: isSaved
						? { type: selected.type, id: selected.id }
						: undefined,
			},
			settings: readStorage<SyncDocs["settings"]>(STORAGE_KEYS.syncSettings) ?? {
				timeZone: timezone.value,
				defaultView: viewCookie.value,
			},
		}
	}

	async function applyLocal({ links, schedules, settings }: SyncDocs) {
		const current = readLocal()
		isApplying = true
		try {
			if (!isSame(links, current.links)) linksStore.links = links
			if (!isSame(schedules.items, current.schedules.items)) {
				scheduleStore.allSchedules = schedules.items
			}
			// A schedule opened from a shared URL stays open.
			if (current.schedules.active !== undefined) {
				const active =
					schedules.items.find(
						(item) => scheduleKey(item) === scheduleKey(schedules.active)
					) ?? null
				if (!isSame(active, scheduleStore.selectedSchedule)) {
					scheduleStore.selectedSchedule = active
				}
			}
			timezone.value = settings.timeZone ?? timezone.value
			viewCookie.value = (settings.defaultView ?? viewCookie.value) as TCalendarView
			// The stores write to localStorage in this tick.
			await nextTick()
		} finally {
			isApplying = false
		}
	}

	function saveSettings() {
		const saved = readStorage<SyncDocs["settings"]>(STORAGE_KEYS.syncSettings)
		if (!session.user.value && !saved) return
		localStorage.setItem(
			STORAGE_KEYS.syncSettings,
			// A cookie that expires while the page is open turns undefined.
			JSON.stringify({
				timeZone: timezone.value ?? saved?.timeZone,
				defaultView: viewCookie.value ?? saved?.defaultView,
			})
		)
	}

	// The cookies are gone after a browser restart. Unrestored, that would sync as the user's choice.
	function restoreSettings() {
		const saved = readStorage<SyncDocs["settings"]>(STORAGE_KEYS.syncSettings)
		if (saved?.timeZone && (timezone.value ?? TIMEZONE_LOCAL) === TIMEZONE_LOCAL) {
			timezone.value = saved.timeZone
		}
		if (saved?.defaultView && calendarStore.view === DEFAULT_SETTINGS.defaultView) {
			viewCookie.value = saved.defaultView as TCalendarView
		}
		saveSettings()
	}

	// ── Sync cycle ──

	function ask(about: "account" | "erased") {
		question.value = about
		isQuestionOpen.value = true
		return false
	}

	/** Resolves to true when both sides are the same. */
	async function runCycle(userId: string, answer?: "add" | "replace"): Promise<boolean> {
		for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
			const stored = readStorage<Base>(STORAGE_KEYS.syncBase)
			if (!answer && stored && stored.userId !== userId) return ask("account")

			const { data } = await request<{ kind: string; version: number; data: unknown }[]>(
				userId,
				"GET",
				"documents"
			)
			const remote = Object.fromEntries(
				data
					.filter(({ kind }) => KINDS.includes(kind as SyncKind))
					.map(({ kind, version, data }) => [kind, { version, data }])
			) as StoredDocs
			const known = answer ? {} : (stored?.docs ?? {})
			// Erased on another device. Merging would erase it here too.
			if (KINDS.some((kind) => known[kind] && !remote[kind])) return ask("erased")

			await until(isResolvingUrl).toBe(false, { timeout: 5_000 })
			// Lets a pending edit reach localStorage. From here to the apply nothing can interleave.
			await nextTick()
			if (!isCurrent(userId)) return false

			const local: SyncDocs =
				answer === "replace"
					? {
							links: {},
							schedules: { items: [], active: null },
							settings: DEFAULT_SETTINGS,
						}
					: readLocal()
			answer = undefined
			const merge = <K extends SyncKind>(kind: K) =>
				mergeDocument(kind, known[kind]?.data, local[kind], remote[kind]?.data)
			const merged = {
				links: merge("links"),
				schedules: merge("schedules"),
				settings: merge("settings"),
			}
			await applyLocal({
				links: merged.links.local,
				schedules: merged.schedules.local,
				settings: merged.settings.local,
			})
			// After the data, never before: a base without its data would look like deletions.
			const base: Base = { userId, docs: remote }
			writeBase(base)
			skippedLinks.value = countLinks(merged.links.local) - countLinks(merged.links.upload)

			if (await upload(base, merged)) return true
			if (!isCurrent(userId)) return false
		}
		throw Object.assign(new Error("Documents keep changing"), { status: 409 })
	}

	/** False when another device wrote first, or the user has changed. */
	async function upload(
		base: Base,
		merged: { [K in SyncKind]: { upload: SyncDocs[K]; isChanged: boolean } }
	): Promise<boolean> {
		for (const kind of KINDS) {
			if (!merged[kind].isChanged) continue
			const data = merged[kind].upload
			try {
				const response = await request<{ version: number }>(
					base.userId,
					"PUT",
					`documents/${kind}`,
					{ version: base.docs[kind]?.version ?? 0, data }
				)
				if (!isCurrent(base.userId)) return false
				Object.assign(base.docs, { [kind]: { version: response.data.version, data } })
				writeBase(base)
			} catch (error) {
				if ((error as RequestError).status === 409) return false
				throw error
			}
		}
		return true
	}

	/** Runs one cycle, one at a time across tabs. `answer` resolves the pending question. */
	function sync(answer?: "add" | "replace"): Promise<boolean> {
		return navigator.locks.request(LOCK, async () => {
			const userId = session.user.value?.id
			if (!userId || isSigningOut || (question.value && !answer)) return false

			const before = status.value
			question.value = null
			status.value = "syncing"
			try {
				const isDone = await runCycle(userId, answer)
				status.value = isDone ? "synced" : "idle"
				if (isDone) lastSyncedAt.value = new Date()
				return isDone
			} catch (error) {
				await handleError(error as RequestError, before === "unauthorized")
				return false
			}
		})
	}

	async function handleError(error: RequestError, isKnownUnauthorized: boolean) {
		const code = error.status
		if (code === 401) {
			status.value = "unauthorized"
			if (!isKnownUnauthorized) {
				toast.warning("Увійдіть знову, щоб синхронізувати дані", {
					description: "Сесія завершилась. Усе збережене лишилось на цьому пристрої",
				})
			}
			await session.fetch()
		} else if (code === 412) {
			// The watcher in `start` takes over with the new user.
			status.value = "idle"
			await session.fetch()
		} else if (code === 429) {
			status.value = "delayed"
			const seconds = Number(error.response?.headers.get("retry-after")) || 60
			notBefore = Date.now() + seconds * 1000
			schedule(0)
		} else if (code ? code >= 500 || code === 409 : error.name === "FetchError") {
			status.value = "delayed"
			schedule(RETRY_MS)
		} else {
			// Our data or code is wrong, so repeating will not help.
			status.value = "failed"
			console.error("[sync] failed:", error)
			toast.error("Не вдалося синхронізувати дані", {
				description: "Вони збережені на цьому пристрої. Деталі в налаштуваннях акаунта",
			})
		}
	}

	function schedule(delay: number) {
		if (!session.user.value || status.value === "failed") return
		clearTimeout(timer)
		timer = setTimeout(sync, Math.max(delay, notBefore - Date.now()))
	}

	function onLocalChange() {
		// A hidden tab only mirrors changes that another tab made and will sync.
		if (!isApplying && document.visibilityState === "visible") schedule(AFTER_CHANGE_MS)
	}

	async function onReturn() {
		if (document.visibilityState !== "visible") return
		// The user may have signed in again elsewhere, or the app was opened offline.
		if (status.value === "unauthorized" || session.error.value) await session.fetch()
		schedule(0)
	}

	function start() {
		watch(
			() => session.user.value?.id,
			(userId) => {
				question.value = null
				if (!userId) return
				status.value = "idle"
				restoreSettings()
				schedule(0)
			},
			{ immediate: true }
		)
		watch(
			[
				() => linksStore.links,
				() => scheduleStore.allSchedules,
				() => scheduleStore.selectedSchedule,
			],
			onLocalChange,
			{ deep: true }
		)
		watch([timezone, viewCookie], () => {
			saveSettings()
			onLocalChange()
		})
		useEventListener(window, ["focus", "online"], onReturn)
		useEventListener(document, "visibilitychange", onReturn)
	}

	// ── Sign-out ──

	/** Ends the session here and at Mindenit ID, then leaves the page. Throws if it fails. */
	async function signOut(options: { clearDevice?: boolean; eraseAccount?: boolean } = {}) {
		const userId = session.user.value?.id
		if (!userId) return
		// Stops a cycle in flight at its next step; the lock waits for it.
		isSigningOut = true
		try {
			await navigator.locks.request(LOCK, async () => {
				// The base stays, so signing in again asks before uploading the erased data.
				if (options.eraseAccount) await request(userId, "DELETE", "documents")
				await session.clear()
				if (options.clearDevice) await clearDevice()
			})
		} catch (error) {
			isSigningOut = false
			throw error
		}
		window.location.assign("/auth/logout")
	}

	async function clearDevice() {
		linksStore.links = {}
		scheduleStore.allSchedules = []
		scheduleStore.selectedSchedule = null
		await nextTick()
		localStorage.removeItem(STORAGE_KEYS.syncBase)
		localStorage.removeItem(STORAGE_KEYS.syncSettings)
	}

	return { status, lastSyncedAt, skippedLinks, question, isQuestionOpen, start, sync, signOut }
})
