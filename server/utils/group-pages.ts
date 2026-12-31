// Cached, so crawlers walking hundreds of group pages do not hit schedule-api each time.
import { Nurekit, type Group } from "@mindenit/nurekit"
import type { GroupPage } from "../../app/types/groups"

const DAY = 24 * 60 * 60
const cache = { maxAge: 60 * 60 }
const nurekit = new Nurekit()

export const getListedGroups = defineCachedFunction(
	async () => {
		// Without `hasEvents` the list is mostly graduated groups. The SDK cannot pass it.
		const { data } = await $fetch<{ data: Group[] }>(
			"https://sh.mindenit.org/api/groups?hasEvents=true"
		)
		return withSlugs(data)
	},
	{ ...cache, name: "listed-groups", getKey: () => "all" }
)

const getGroupPage = defineCachedFunction(
	async (id: number): Promise<GroupPage> => {
		const groups = await getListedGroups()
		const group = groups.find((item) => item.id === id)!

		const now = Math.floor(Date.now() / 1000)
		const getLessons = async (startedAt: number, endedAt: number) => {
			const schedule = await nurekit.groups.getSchedule({
				id,
				startedAt,
				endedAt,
				filters: {},
			})
			return schedule.sort((a, b) => a.startedAt - b.startedAt)
		}
		const [schedule, subjects, teachers] = await Promise.all([
			// Far enough ahead to reach the next lessons over the holidays.
			getLessons(now - DAY, now + 90 * DAY),
			nurekit.groups.getSubjects(id),
			nurekit.groups.getTeachers(id),
		])

		const first = schedule.find((lesson) => lesson.endedAt >= now)
		let lessons = schedule.filter((l) => first && l.startedAt < first.startedAt + 14 * DAY)
		// Nothing ahead: show the last two weeks of classes, so the page is not empty.
		if (!first) {
			const past = await getLessons(now - 180 * DAY, now)
			const last = past.at(-1)
			lessons = past.filter((l) => last && l.startedAt > last.startedAt - 14 * DAY)
		}

		// "ПЗПІ-24-1" is a sibling of every other "ПЗПІ-24-…".
		const stem = group.name.slice(0, group.name.lastIndexOf("-") + 1)

		return {
			...group,
			siblings: groups
				.filter((g) => stem && g.id !== id && g.name.startsWith(stem))
				.sort((a, b) => a.name.localeCompare(b.name, "uk", { numeric: true })),
			lessons: lessons.map(({ id, startedAt, endedAt, type, subject }) => ({
				id,
				startedAt,
				endedAt,
				type,
				subject: subject.title,
			})),
			subjects: subjects.map(({ id, name }) => ({ id, name })),
			teachers: teachers.map(({ id, fullName }) => ({ id, name: fullName })),
		}
	},
	// swr would hand a rarely opened group a days-old schedule while it refetches.
	{ ...cache, swr: false, name: "group-page", getKey: (id: number) => String(id) }
)

/** `key` is a slug, an old numeric id, or the name as someone typed it. */
export async function findGroupPage(key: string) {
	const groups = await getListedGroups()
	const group =
		groups.find((g) => g.slug === key) ??
		groups.find((g) => String(g.id) === key) ??
		groups.find((g) => g.slug === slugify(key))
	// Checked outside the cache, so unknown keys cannot fill it.
	if (!group) throw createError({ statusCode: 404, statusMessage: "Not Found" })
	return getGroupPage(group.id)
}
