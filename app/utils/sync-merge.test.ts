import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { Link, LinksStore } from "~/stores/links"
import { normalizeLinkUrl } from "./link-rules.ts"
import { DEFAULT_SETTINGS, isSame, mergeDocument, type SyncDocs } from "./sync-merge.ts"

const link = (id: string, extra: object = {}): Link => ({
	id,
	name: id,
	url: `https://example.com/${id}`,
	...extra,
})

const subject = (id: number) => ({ id, title: `Subject ${id}`, brief: `S${id}` })

/** One subject with lectures only, or nothing when there are no links. */
const lectures = (...links: Link[]): LinksStore =>
	links.length ? { 1: { subject: subject(1), events: { Лк: links } } } : {}

const ids = (doc: LinksStore, id = "1", type = "Лк") =>
	doc[id]?.events[type]?.map((item) => item.id) ?? []

const mergeLinks = (base: LinksStore | undefined, local: LinksStore, remote?: LinksStore) =>
	mergeDocument("links", base, local, remote)

const kn = { type: "group" as const, id: 1, name: "КН-21-1" }
const teacher = { type: "teacher" as const, id: 1, name: "Іваненко І. І." }
const it2 = { type: "group" as const, id: 2, name: "ІТ-22-2" }
const ref = ({ type, id }: typeof kn | typeof teacher) => ({ type, id })

describe("links", () => {
	it("joins both sides on the first sign-in", () => {
		const { local, upload, isChanged } = mergeLinks(
			undefined,
			lectures(link("a"), link("b")),
			lectures(link("b"), link("c"))
		)
		assert.deepEqual(ids(local), ["b", "c", "a"])
		assert.deepEqual(upload, local)
		assert.equal(isChanged, true)
	})

	it("creates the document even when there is nothing to put in it", () => {
		assert.equal(mergeLinks(undefined, {}).isChanged, true)
	})

	it("deletes what one side deleted and the other left alone", () => {
		const base = lectures(link("a"), link("b"), link("c"))
		const { local } = mergeLinks(
			base,
			lectures(link("b"), link("c")),
			lectures(link("a"), link("b"))
		)
		assert.deepEqual(ids(local), ["b"])
	})

	it("keeps an edit over a deletion, and the local value when both edited", () => {
		const base = lectures(link("a"), link("b"))
		const { local } = mergeLinks(
			base,
			lectures(link("a", { name: "mine" }), link("b", { name: "mine" })),
			lectures(link("b", { name: "theirs" }))
		)
		assert.deepEqual(
			local["1"]!.events["Лк"]!.map(({ id, name }) => [id, name]),
			[
				["b", "mine"],
				["a", "mine"],
			]
		)
	})

	it("keeps a link added to a subject that the other side emptied", () => {
		const base = lectures(link("a"))
		const added = lectures(link("a"), link("b"))
		assert.deepEqual(mergeLinks(base, {}, added).upload, lectures(link("b")))
		assert.deepEqual(mergeLinks(base, added, {}).upload, lectures(link("b")))
	})

	it("preserves unknown fields of the entry, subject and link", () => {
		const remote = {
			1: {
				subject: { ...subject(1), color: "red" },
				events: { Лк: [link("a", { pinned: true })] },
				note: { text: "x" },
			},
		} as LinksStore
		const { upload } = mergeLinks(
			lectures(link("a")),
			lectures(link("a", { name: "new" })),
			remote
		)
		assert.deepEqual(upload, {
			1: { ...remote["1"], events: { Лк: [link("a", { name: "new", pinned: true })] } },
		})
	})

	it("ignores the key order Postgres returns", () => {
		const { url, name, id } = link("a")
		const remote = lectures({ url, name, id })
		assert.equal(mergeLinks(lectures(link("a")), lectures(link("a")), remote).isChanged, false)
	})

	const invalid: [string, LinksStore][] = [
		["a bad address", lectures(link("x", { url: "zoom" }))],
		["another scheme", lectures(link("x", { url: "javascript:alert(1)" }))],
		["a long name", lectures(link("x", { name: "a".repeat(256) }))],
		["a long id", lectures(link("x".repeat(65)))],
		["no id", lectures(link("", { id: undefined }))],
		["a NUL character", lectures(link("x", { name: "a\0" }))],
		["an unknown type", { 1: { subject: subject(1), events: { Лекція: [link("x")] } } }],
		["another subject's key", { 1: { subject: subject(2), events: { Лк: [link("x")] } } }],
	]
	for (const [name, doc] of invalid) {
		it(`keeps a link with ${name} on the device only`, () => {
			const first = mergeLinks(undefined, doc, {})
			assert.deepEqual(first.local, doc)
			assert.equal(first.isChanged, false)
			assert.deepEqual(mergeLinks(first.upload, first.local, {}).local, doc)
		})
	}

	it("does not delete a synced link that became invalid here", () => {
		const base = lectures(link("a"), link("b"))
		const broken = lectures(link("a", { url: "zoom" }), link("b"))
		const synced = mergeLinks(base, broken, base)
		assert.equal(synced.isChanged, false)
		assert.equal(synced.local["1"]!.events["Лк"]!.find(({ id }) => id === "a")?.url, "zoom")
		// Deleted elsewhere: still not lost here.
		assert.deepEqual(ids(mergeLinks(base, broken, lectures(link("b"))).local), ["b", "a"])
	})

	it("keeps both links that share an id", () => {
		const doc = lectures(link("a"), link("a", { name: "other" }))
		const { local, upload } = mergeLinks(undefined, doc, {})
		assert.deepEqual(local, doc)
		assert.deepEqual(ids(upload), ["a"])
	})

	it("uploads up to the limit, synced links first, and keeps the rest", () => {
		const many = (prefix: string, count: number) =>
			Array.from({ length: count }, (_, i) => link(`${prefix}${i}`))
		const remote = lectures(...many("r", 999))
		const local = lectures(...many("l", 3), ...many("r", 999))
		const first = mergeLinks(remote, local, remote)
		assert.equal(ids(first.upload).length, 1000)
		assert.equal(ids(first.upload).at(-1), "l0")
		assert.equal(ids(first.local).length, 1002)

		const second = mergeLinks(first.upload, first.local, first.upload)
		assert.equal(second.isChanged, false)
		assert.equal(ids(second.local).length, 1002)
	})
})

describe("schedules", () => {
	const merge = (
		base: SyncDocs["schedules"] | undefined,
		local: SyncDocs["schedules"],
		remote?: SyncDocs["schedules"]
	) => mergeDocument("schedules", base, local, remote)

	it("tells a group from a teacher with the same id", () => {
		const base = { items: [kn, teacher], active: null }
		const { upload } = merge(base, { items: [teacher], active: null }, base)
		assert.deepEqual(upload.items, [teacher])
	})

	it("takes the account's active schedule when none is chosen here", () => {
		const remote = { items: [kn], active: ref(kn) }
		assert.deepEqual(merge(undefined, { items: [], active: null }, remote).local, remote)
	})

	it("does not count a shared-URL schedule as a choice", () => {
		const base = { items: [kn, it2], active: ref(kn) }
		const remote = { items: [kn, it2], active: ref(it2) }
		const merged = merge(base, { items: [kn, it2], active: undefined }, remote)
		assert.equal(merged.isChanged, false)
		assert.deepEqual(merged.local.active, ref(it2))
	})

	it("replaces an active schedule that was removed", () => {
		const base = { items: [kn, it2], active: ref(kn) }
		const { upload } = merge(base, base, { items: [it2], active: ref(kn) })
		assert.deepEqual(upload.active, ref(it2))
	})

	it("preserves unknown fields of the document, item and active", () => {
		const remote = {
			items: [{ ...kn, color: "red" }],
			active: { ...ref(kn), since: 1 },
			order: "manual",
		}
		const local = { items: [{ ...kn, color: "red" }, it2], active: ref(kn) }
		assert.deepEqual(merge(remote, local, remote).upload, {
			...remote,
			items: [...remote.items, it2],
		})
	})
})

describe("settings", () => {
	const merge = (
		base: SyncDocs["settings"] | undefined,
		local: SyncDocs["settings"],
		remote?: SyncDocs["settings"]
	) => mergeDocument("settings", base, local, remote)
	const kyiv = { timeZone: "Europe/Kyiv", defaultView: "week" }

	it("prefers the account over local defaults on the first sign-in", () => {
		assert.deepEqual(merge(undefined, DEFAULT_SETTINGS, kyiv).local, kyiv)
		assert.deepEqual(
			merge(undefined, { ...DEFAULT_SETTINGS, defaultView: "day" }, kyiv).local,
			{ timeZone: "Europe/Kyiv", defaultView: "day" }
		)
	})

	it("preserves unknown settings and fills in missing ones", () => {
		assert.deepEqual(merge({}, kyiv, { snow: true } as object).upload, { snow: true, ...kyiv })
	})
})

it("two devices settle on the same documents without further writes", () => {
	const base = lectures(link("a"), link("b"), link("c"))
	const one = lectures(link("c"), link("d"), link("b", { name: "one" }))
	const two = lectures(link("a", { name: "two" }), link("b"), link("e"))
	const first = mergeLinks(base, one, base)
	const second = mergeLinks(base, two, first.upload)
	const third = mergeLinks(first.upload, first.local, second.upload)
	assert.ok(isSame(third.local, second.local))
	assert.equal(third.isChanged, false)
	assert.deepEqual(ids(third.local).sort(), ["a", "b", "d", "e"])
})

it("normalizes link addresses", () => {
	const cases: [string, string | null][] = [
		[" zoom.us/j/1 ", "https://zoom.us/j/1"],
		["http://localhost:3000/a", "http://localhost:3000/a"],
		["https://meet.google.com/x", "https://meet.google.com/x"],
		["", null],
		["пара", null],
		["javascript:alert(1)", null],
		["ftp://example.com", null],
		[`https://example.com/${"a".repeat(2048)}`, null],
	]
	for (const [input, expected] of cases) assert.equal(normalizeLinkUrl(input), expected, input)
})
