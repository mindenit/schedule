/** What the public `/groups/<slug>` page shows. Rooms are left out on purpose. */
export type GroupPage = {
	id: number
	name: string
	slug: string
	siblings: { id: number; name: string; slug: string }[]
	lessons: {
		id: number
		startedAt: number
		endedAt: number
		type: import("@mindenit/nurekit").EventType
		subject: string
	}[]
	subjects: { id: number; name: string }[]
	teachers: { id: number; name: string }[]
}
