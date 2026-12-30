/**
 * Three-way merges for account sync. `base` is the document both sides last agreed on:
 * a side that still equals it has not changed and yields to the other; if both changed, local wins.
 */
import type { LinksStore, Link } from "~/stores/links"
import type { GenericScheduleItem } from "~/types/schedule"
import { SCHEDULE_TYPES } from "../constants/schedule.ts"
import { TIMEZONE_LOCAL } from "../constants/timezones.ts"
import { isEventType, isStorableText, isValidLink, isValidLinkSubject } from "./link-rules.ts"

const MAX_LINKS = 1000
const MAX_SCHEDULES = 200

type ScheduleRef = Pick<GenericScheduleItem, "type" | "id">

export interface SyncDocs {
	links: LinksStore
	schedules: {
		items: GenericScheduleItem[]
		/** Undefined locally while a schedule from a shared URL is open: that is not a choice. */
		active?: ScheduleRef | null
	}
	settings: { timeZone?: string; defaultView?: string }
}

export type SyncKind = keyof SyncDocs

interface Merged<T> {
	/** For this device: everything, including items the server would reject. */
	local: T
	/** For the server. */
	upload: T
}

interface Item<T> {
	key: string
	value: T
	isValid?: boolean
}

const canonical = (value: unknown) =>
	JSON.stringify(value, (_, item) =>
		item && typeof item === "object" && !Array.isArray(item)
			? Object.fromEntries(
					Object.keys(item)
						.sort()
						.map((key) => [key, item[key]])
				)
			: item
	)

/** Deep equality that ignores key order, because Postgres does not keep it. */
export const isSame = (a: unknown, b: unknown) => canonical(a) === canonical(b)

/** Merges one item field by field, so fields only another client knows survive. Undefined = deleted. */
function mergeFields<T extends object>(base?: T, local?: T, remote?: T): T | undefined {
	if (!local || !remote) return isSame(local, base) ? remote : local

	type Fields = Record<string, unknown>
	const [b, l, r] = [(base ?? {}) as Fields, local as Fields, remote as Fields]
	return Object.fromEntries(
		[...new Set([...Object.keys(r), ...Object.keys(l)])]
			.map((key) => [key, isSame(l[key], b[key]) ? r[key] : l[key]])
			.filter(([, value]) => value !== undefined)
	) as T
}

const toMap = <T>(items: Item<T>[]) => new Map(items.map(({ key, value }) => [key, value]))

/**
 * Local items that are invalid, repeat a key or do not fit in `max` stay on the device and out of
 * the upload. The server keeps its own copy of an item that is broken only here.
 */
function mergeItems<T extends object>(
	baseItems: Item<T>[],
	localItems: Item<T>[],
	remoteItems: Item<T>[],
	max = Infinity
): Merged<Item<T>[]> {
	const base = toMap(baseItems)
	const remote = toMap(remoteItems)
	const local = new Map<string, T>()
	const kept: Item<T>[] = []
	for (const item of localItems) {
		if (item.isValid && !local.has(item.key)) local.set(item.key, item.value)
		else kept.push(item)
	}

	// Without this a broken copy of a synced item would look like a deletion.
	const broken = new Set(kept.map(({ key }) => key).filter((key) => !local.has(key)))
	for (const key of broken) {
		const synced = base.get(key)
		if (synced) local.set(key, synced)
	}

	// The account's order first: it is stable across devices, and `max` drops only new items.
	const merged = [...new Set([...remote.keys(), ...local.keys()])].flatMap((key) => {
		const value = mergeFields(base.get(key), local.get(key), remote.get(key))
		return value ? [{ key, value }] : []
	})
	return {
		local: [...merged.filter(({ key }) => !broken.has(key)), ...kept],
		upload: merged.slice(0, max),
	}
}

type LinksEntry = LinksStore[string]
type EntryFields = Omit<LinksEntry, "events">

const linkItems = (doc: LinksStore): Item<Link>[] =>
	Object.entries(doc).flatMap(([subjectId, { subject, events }]) =>
		Object.entries(events).flatMap(([type, links]) =>
			links.map((link) => ({
				key: JSON.stringify([subjectId, type, link.id]),
				value: link,
				isValid:
					isValidLinkSubject(subjectId, subject) &&
					isEventType(type) &&
					isValidLink(link),
			}))
		)
	)

const entryItems = (doc: LinksStore): Item<EntryFields>[] =>
	Object.entries(doc).map(([subjectId, { events: _, ...fields }]) => ({
		key: subjectId,
		value: fields,
		isValid: isValidLinkSubject(subjectId, fields.subject),
	}))

function mergeLinks(base: LinksStore = {}, local: LinksStore, remote: LinksStore = {}) {
	const links = mergeItems(linkItems(base), linkItems(local), linkItems(remote), MAX_LINKS)
	const entries = mergeItems(entryItems(base), entryItems(local), entryItems(remote))
	// One side can delete a subject with its last link while the other adds a link to it.
	const known = toMap([...entryItems(base), ...entryItems(remote), ...entryItems(local)])

	const build = (linkList: Item<Link>[], entryList: Item<EntryFields>[]): LinksStore => {
		const events = new Map<string, Map<string, Link[]>>()
		for (const { key, value } of linkList) {
			const [subjectId, type] = JSON.parse(key) as [string, string]
			const types = events.get(subjectId) ?? new Map<string, Link[]>()
			events.set(subjectId, types.set(type, [...(types.get(type) ?? []), value]))
		}
		const fields = toMap(entryList)
		const emptyIds = [...fields.keys()].filter((id) => Object.hasOwn(remote, id))
		return Object.fromEntries(
			[...new Set([...events.keys(), ...emptyIds])].map((id) => [
				id,
				{
					...(fields.get(id) ?? known.get(id)!),
					events: Object.fromEntries(events.get(id) ?? []),
				},
			])
		)
	}
	return {
		local: build(links.local, entries.local),
		upload: build(links.upload, entries.upload),
	}
}

export const scheduleKey = (schedule?: ScheduleRef | null) =>
	schedule ? `${schedule.type}:${schedule.id}` : ""

const scheduleItems = (doc?: SyncDocs["schedules"]): Item<GenericScheduleItem>[] =>
	(doc?.items ?? []).map((item) => ({
		key: scheduleKey(item),
		value: item,
		isValid:
			Object.hasOwn(SCHEDULE_TYPES, item.type) &&
			Number.isSafeInteger(item.id) &&
			isStorableText(item.name),
	}))

function mergeSchedules(
	base: SyncDocs["schedules"] | undefined,
	local: SyncDocs["schedules"],
	remote: SyncDocs["schedules"] | undefined
): Merged<SyncDocs["schedules"]> {
	const items = mergeItems(
		scheduleItems(base),
		scheduleItems(local),
		scheduleItems(remote),
		MAX_SCHEDULES
	)
	const isUntouched =
		local.active === undefined || scheduleKey(local.active) === scheduleKey(base?.active)
	const active = (isUntouched ? remote?.active : local.active) ?? null

	const build = (list: Item<GenericScheduleItem>[]) => {
		// The account's own object, when it is the same schedule, may carry unknown fields.
		const choices =
			scheduleKey(active) === scheduleKey(remote?.active)
				? [remote?.active]
				: [active, remote?.active]
		const found = choices.find((ref) => list.some(({ key }) => key === scheduleKey(ref)))
		const first = list[0]?.value
		return {
			items: list.map(({ value }) => value),
			// The active one may have just been removed: fall back like `removeSchedule` does.
			active: active && (found ?? (first ? { type: first.type, id: first.id } : null)),
		}
	}
	return { local: build(items.local), upload: { ...remote, ...build(items.upload) } }
}

export const DEFAULT_SETTINGS = { timeZone: TIMEZONE_LOCAL, defaultView: "month" }

function mergeSettings(
	// On the first sign-in an untouched default is not a choice, so the account's value wins.
	base: SyncDocs["settings"] = DEFAULT_SETTINGS,
	local: SyncDocs["settings"],
	remote?: SyncDocs["settings"]
): Merged<SyncDocs["settings"]> {
	const pick = (key: keyof SyncDocs["settings"]) =>
		local[key] === base[key] ? (remote?.[key] ?? local[key]) : local[key]
	const merged = { timeZone: pick("timeZone"), defaultView: pick("defaultView") }
	return { local: merged, upload: { ...remote, ...merged } }
}

const MERGES: {
	[K in SyncKind]: (
		base: SyncDocs[K] | undefined,
		local: SyncDocs[K],
		remote: SyncDocs[K] | undefined
	) => Merged<SyncDocs[K]>
} = { links: mergeLinks, schedules: mergeSchedules, settings: mergeSettings }

export function mergeDocument<K extends SyncKind>(
	kind: K,
	base: SyncDocs[K] | undefined,
	local: SyncDocs[K],
	remote: SyncDocs[K] | undefined
): Merged<SyncDocs[K]> & { isChanged: boolean } {
	const merged = MERGES[kind](base, local, remote)
	return { ...merged, isChanged: !remote || !isSame(merged.upload, remote) }
}
