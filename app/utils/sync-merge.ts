/**
 * Three-way merges for account sync. `base` is the document both sides last agreed on:
 * a side that still equals it has not changed and yields to the other; if both changed, local wins.
 */
import type { LinksStore, Link } from "~/stores/links"
import type { GenericScheduleItem } from "~/types/schedule"

import { SCHEDULE_TYPES } from "../constants/schedule.ts"
import { isEventType, isStorableText, isValidLink, isValidLinkSubject } from "./link-rules.ts"

const MAX_LINKS = 1000
const MAX_SCHEDULES = 200

type ScheduleRef = Pick<GenericScheduleItem, "type" | "id">

export interface SyncDocs {
	links: { subjects: LinksStore }
	/** Only the saved list: which one is open is chosen per device. */
	schedules: { items: GenericScheduleItem[] }
	/** Holds only what the user chose, so a default never overrides another device. */
	settings: { timeZone?: string }
}

export type SyncKind = keyof SyncDocs

/** `id` changes when a document is erased and created again. */
export type StoredDocs = {
	[K in SyncKind]?: { id: string; version: number; data: SyncDocs[K] }
}

/** `mindenit:sync:base`: what this device and the account last agreed on. */
export interface Base {
	userId: string
	docs: StoredDocs
	/** The data may have been changed by someone signed out: join both sides, delete nothing. */
	isSignedOut?: boolean
	/** This device erased the account: ask before uploading again. */
	isErased?: boolean
}

/** What to merge against, or what the user has to decide before anything may sync. */
export function readBase(
	stored: Base | null,
	userId: string,
	remote: StoredDocs
): { question: "account" | "erased" } | { known: StoredDocs } {
	if (stored && stored.userId !== userId) return { question: "account" }
	const seen = stored?.docs ?? {}
	// Erased on another device, maybe created again since. Merging would erase it here too.
	const isGone = (Object.keys(seen) as SyncKind[]).some(
		(kind) => remote[kind]?.id !== seen[kind]!.id
	)
	if (stored?.isErased || isGone) return { question: "erased" }
	return { known: stored?.isSignedOut ? {} : seen }
}

/** The base to leave behind on sign-out when the data stays on the device. */
export function signedOutBase(stored: Base | null, userId: string, isErased: boolean): Base {
	// Another account's base still has its question to ask.
	if (stored && stored.userId !== userId) return stored
	return isErased
		? { userId, docs: {}, isErased }
		: { ...stored, userId, docs: stored?.docs ?? {}, isSignedOut: true }
}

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
	const build = (list: Item<GenericScheduleItem>[]) => list.map(({ value }) => value)
	return {
		local: { items: build(items.local) },
		upload: { ...remote, items: build(items.upload) },
	}
}

function mergeSettings(
	base: SyncDocs["settings"] = {},
	local: SyncDocs["settings"],
	remote?: SyncDocs["settings"]
): Merged<SyncDocs["settings"]> {
	const timeZone =
		local.timeZone === base.timeZone ? (remote?.timeZone ?? local.timeZone) : local.timeZone
	const merged = timeZone ? { timeZone } : {}
	return { local: merged, upload: { ...remote, ...merged } }
}

const MERGES: {
	[K in SyncKind]: (
		base: SyncDocs[K] | undefined,
		local: SyncDocs[K],
		remote: SyncDocs[K] | undefined
	) => Merged<SyncDocs[K]>
} = {
	links: (base, local, remote) => {
		const merged = mergeLinks(base?.subjects, local.subjects, remote?.subjects)
		return {
			local: { subjects: merged.local },
			upload: { ...remote, subjects: merged.upload },
		}
	},
	schedules: mergeSchedules,
	settings: mergeSettings,
}

export function mergeDocument<K extends SyncKind>(
	kind: K,
	base: SyncDocs[K] | undefined,
	local: SyncDocs[K],
	remote: SyncDocs[K] | undefined
): Merged<SyncDocs[K]> & { isChanged: boolean } {
	const merged = MERGES[kind](base, local, remote)
	return { ...merged, isChanged: !remote || !isSame(merged.upload, remote) }
}
