/** What the public `/groups/<id>` page shows. Rooms are left out on purpose. */
export type GroupPage = {
	name: string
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
