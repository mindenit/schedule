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
		return data.map(({ id, name }) => ({ id, name }))
	},
	{ ...cache, name: "listed-groups", getKey: () => "all" }
)

export const getGroupPage = defineCachedFunction(
	async (id: number): Promise<GroupPage> => {
		const group = (await getListedGroups()).find((item) => item.id === id)
		// A thrown error is not cached, so unknown ids cannot fill the cache.
		if (!group) throw createError({ statusCode: 404, statusMessage: "Not Found" })

		const now = Math.floor(Date.now() / 1000)
		const [schedule, subjects, teachers] = await Promise.all([
			// Far enough ahead to reach the next lessons over the holidays.
			nurekit.groups.getSchedule({
				id,
				startedAt: now - DAY,
				endedAt: now + 90 * DAY,
				filters: {},
			}),
			nurekit.groups.getSubjects(id),
			nurekit.groups.getTeachers(id),
		])

		const sorted = schedule.sort((a, b) => a.startedAt - b.startedAt)
		const first = sorted.find((lesson) => lesson.endedAt >= now)

		return {
			name: group.name,
			lessons: sorted
				.filter((l) => first && l.startedAt < first.startedAt + 14 * DAY)
				.map(({ id, startedAt, endedAt, type, subject }) => ({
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
