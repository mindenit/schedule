import type { Subject } from "@mindenit/nurekit"
import type { Link } from "~/stores/links"
import { EVENT_TYPE_LABELS } from "../constants/calendar.ts"

// What schedule-api accepts in a synced document. It rejects the whole document for one bad link.
const MAX_ID = 64
const MAX_TEXT = 255
const MAX_URL = 2048

export function isStorableText(value: unknown, max = MAX_TEXT): value is string {
	return typeof value === "string" && value.length <= max && !/\0|\p{Surrogate}/u.test(value)
}

function isWebUrl(url: string): boolean {
	if (!/^https?:\/\//i.test(url)) return false
	try {
		return Boolean(new URL(url)) // URL.canParse is missing in Safari before 17
	} catch {
		return false
	}
}

export function isValidLink(link: Link): boolean {
	return (
		isStorableText(link.id, MAX_ID) &&
		link.id !== "" &&
		isStorableText(link.name) &&
		isStorableText(link.url, MAX_URL) &&
		isWebUrl(link.url.trim()) &&
		["undefined", "boolean"].includes(typeof link.isPrimaryVideo)
	)
}

export function isValidLinkSubject(subjectId: string, subject: Subject): boolean {
	return (
		/^-?\d{1,16}$/.test(subjectId) &&
		Number.isSafeInteger(subject?.id) &&
		String(subject.id) === subjectId &&
		isStorableText(subject.title) &&
		isStorableText(subject.brief)
	)
}

export const isEventType = (type: string): boolean => Object.hasOwn(EVENT_TYPE_LABELS, type)

/** The address as it should be saved, `https://` added when it has no scheme. Null if not a web address. */
export function normalizeLinkUrl(input: unknown): string | null {
	if (typeof input !== "string") return null
	const text = input.trim()
	const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(text)
	const url = hasScheme ? text : `https://${text}`
	if (!isWebUrl(url) || !isStorableText(url, MAX_URL)) return null
	// Without a scheme a plain word would pass as a host name.
	return hasScheme || new URL(url).hostname.includes(".") ? url : null
}
