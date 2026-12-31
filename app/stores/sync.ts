import { until, useEventListener } from "@vueuse/core"
import { defineStore, storeToRefs } from "pinia"
import { isResolvingUrl } from "~/composables/useUrlState"
import { STORAGE_KEYS } from "~/constants/storage"
import { TIMEZONE_LOCAL } from "~/constants/timezones"
import type { LinksStore } from "~/stores/links"
import type { GenericScheduleItem } from "~/types/schedule"
import {
	isSame,
	mergeDocument,
	readBase,
	scheduleKey,
	signedOutBase,
	type Base,
	type StoredDocs,
	type SyncDocs,
	type SyncKind,
} from "~/utils/sync-merge"

const LOCK = "mindenit:sync"
const KINDS: SyncKind[] = ["links", "schedules", "settings"]
const MAX_ATTEMPTS = 3
const AFTER_CHANGE_MS = 2_000
const RETRY_MS = 60_000
const TIMEOUT_MS = 30_000

interface RequestError {
	name?: string
	status?: number
	response?: { headers: Headers }
}

const readStorage = <T>(key: string) => JSON.parse(localStorage.getItem(key) ?? "null") as T | null
const writeBase = (base: Base) => localStorage.setItem(STORAGE_KEYS.syncBase, JSON.stringify(base))

const countLinks = ({ subjects }: SyncDocs["links"]) =>
	Object.values(subjects)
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

	// The default is not a choice: it must not override what another device chose.
	const chosenSettings = (timeZone?: string): SyncDocs["settings"] =>
		timeZone && timeZone !== TIMEZONE_LOCAL ? { timeZone } : {}

	// Read from localStorage, not from the refs: another tab may have just synced, and its base
	// can be visible here before the refs have caught up. That would look like local deletions.
	function readLocal(): SyncDocs {
		return {
			links: { subjects: readStorage<LinksStore>(STORAGE_KEYS.links) ?? {} },
			schedules: {
				items: readStorage<GenericScheduleItem[]>(STORAGE_KEYS.schedules) ?? [],
			},
			settings:
				readStorage<SyncDocs["settings"]>(STORAGE_KEYS.syncSettings) ??
				chosenSettings(timezone.value),
		}
	}

	/** The schedule to have open after `items` replace the saved ones. */
	function nextSelected(saved: GenericScheduleItem[], items: GenericScheduleItem[]) {
		const selected = scheduleStore.selectedSchedule
		const isSaved = saved.some((item) => scheduleKey(item) === scheduleKey(selected))
		if (isSaved) {
			const kept = items.find((item) => scheduleKey(item) === scheduleKey(selected))
			return kept ?? items[0] ?? null
		}
		// A schedule opened from a shared URL stays open.
		return !selected && items.length === 1 ? items[0]! : selected
	}

	async function applyLocal({ links, schedules, settings }: SyncDocs) {
		const current = readLocal()
		isApplying = true
		try {
			if (!isSame(links, current.links)) linksStore.links = links.subjects
			if (!isSame(schedules.items, current.schedules.items)) {
				scheduleStore.allSchedules = schedules.items
			}
			const selected = nextSelected(current.schedules.items, schedules.items)
			if (!isSame(selected, scheduleStore.selectedSchedule)) {
				scheduleStore.selectedSchedule = selected
			}
			timezone.value = settings.timeZone ?? timezone.value
			// The stores write to localStorage in this tick.
			await nextTick()
		} finally {
			isApplying = false
		}
	}

	function saveSettings() {
		const saved = readStorage<SyncDocs["settings"]>(STORAGE_KEYS.syncSettings)
		if (!session.user.value && !saved) return
		// A cookie that expires while the page is open turns undefined.
		const timeZone = timezone.value ?? saved?.timeZone
		localStorage.setItem(
			STORAGE_KEYS.syncSettings,
			// Once something was chosen, going back to "local" is a choice too.
			JSON.stringify(saved?.timeZone ? { timeZone } : chosenSettings(timeZone))
		)
	}

	// The cookie is gone after a browser restart. Unrestored, that would sync as the user's choice.
	function restoreSettings() {
		const saved = readStorage<SyncDocs["settings"]>(STORAGE_KEYS.syncSettings)
		if (saved?.timeZone && (timezone.value ?? TIMEZONE_LOCAL) === TIMEZONE_LOCAL) {
			timezone.value = saved.timeZone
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

			const { data } = await request<
				{ kind: string; id: string; version: number; data: unknown }[]
			>(userId, "GET", "documents")
			const remote = Object.fromEntries(
				data
					.filter(({ kind }) => KINDS.includes(kind as SyncKind))
					.map(({ kind, ...document }) => [kind, document])
			) as StoredDocs
			const checked = answer ? { known: {} as StoredDocs } : readBase(stored, userId, remote)
			if ("question" in checked) return ask(checked.question)
			const { known } = checked

			await until(isResolvingUrl).toBe(false, { timeout: 5_000 })
			// Lets a pending edit reach localStorage. From here to the apply nothing can interleave.
			await nextTick()
			if (!isCurrent(userId)) return false

			const local: SyncDocs =
				answer === "replace"
					? {
							links: { subjects: {} },
							schedules: { items: [] },
							settings: {},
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
				const response = await request<{ id: string; version: number }>(
					base.userId,
					"PUT",
					`documents/${kind}`,
					{ version: base.docs[kind]?.version ?? 0, data }
				)
				if (!isCurrent(base.userId)) return false
				Object.assign(base.docs, { [kind]: { ...response.data, data } })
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
		watch([() => linksStore.links, () => scheduleStore.allSchedules], onLocalChange, {
			deep: true,
		})
		watch(timezone, () => {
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
				if (options.eraseAccount) await request(userId, "DELETE", "documents")
				await session.clear()
				if (options.clearDevice) await clearDevice()
				else {
					const stored = readStorage<Base>(STORAGE_KEYS.syncBase)
					writeBase(signedOutBase(stored, userId, !!options.eraseAccount))
				}
			})
		} catch (error) {
			isSigningOut = false
			throw error
		}
		window.location.assign("/auth/logout")
	}

	async function clearDevice() {
		// First: a tab closed halfway must not leave a base that reads as "all deleted".
		localStorage.removeItem(STORAGE_KEYS.syncBase)
		linksStore.links = {}
		scheduleStore.allSchedules = []
		scheduleStore.selectedSchedule = null
		await nextTick()
		localStorage.removeItem(STORAGE_KEYS.syncSettings)
	}

	return {
		status,
		lastSyncedAt,
		skippedLinks,
		question,
		isQuestionOpen,
		start,
		sync,
		signOut,
	}
})
