import type { Schedule } from "@mindenit/nurekit"

/** Classes not yet over at `after` that share the earliest start time. */
export function nextEventsAfter(events: Schedule[], after: Date): Schedule[] {
	const from = after.getTime() / 1000
	let start = Infinity
	for (const e of events) if (e.endedAt > from && e.startedAt < start) start = e.startedAt
	return events.filter((e) => e.startedAt === start && e.endedAt > from)
}

/** Parallel copies of one class (same subject, type and time) become one entry. */
export function mergeSame(events: Schedule[]): Schedule[][] {
	const entries = new Map<string, Schedule[]>()
	for (const e of events) {
		const key = `${e.subject.id}-${e.type}-${e.startedAt}-${e.endedAt}`
		const entry = entries.get(key)
		if (entry) entry.push(e)
		else entries.set(key, [e])
	}
	return [...entries.values()]
}

const byStart = (a: Schedule, b: Schedule) => a.startedAt - b.startedAt

/** The classes that follow the next slot, soonest first. */
export function laterEvents(events: Schedule[], after: Date, limit: number): Schedule[][] {
	const next = nextEventsAfter(events, after)[0]
	if (!next) return []
	const later = events.filter((e) => e.startedAt > next.startedAt).sort(byStart)
	return mergeSame(later).slice(0, limit)
}

/** The first upcoming credit or exam of every subject, soonest first. */
export function sessionEvents(events: Schedule[], after: Date): Schedule[][] {
	const from = after.getTime() / 1000
	const exams = events.filter((e) => (e.type === "Зал" || e.type === "Екз") && e.endedAt > from)
	const first = new Map<string, Schedule[]>()
	for (const entry of mergeSame(exams.sort(byStart))) {
		const key = `${entry[0]!.subject.id}-${entry[0]!.type}`
		if (!first.has(key)) first.set(key, entry)
	}
	return [...first.values()]
}
