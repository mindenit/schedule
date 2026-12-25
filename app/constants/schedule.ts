export const SCHEDULE_ICONS: Record<string, string> = {
	group: "ph:users",
	teacher: "ph:chalkboard-teacher",
	auditorium: "ph:buildings",
}

export const SCHEDULE_TYPES: Record<string, string> = {
	group: "Група",
	teacher: "Викладач",
	auditorium: "Аудиторія",
}

export const ITEMS_PER_PAGE = 20

export const getScheduleIcon = (type: string): string => SCHEDULE_ICONS[type] || "ph:calendar-blank"

export const getScheduleTypeLabel = (type: string): string => SCHEDULE_TYPES[type] || "Розклад"
