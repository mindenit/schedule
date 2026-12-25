/**
 * Today's academic year of the selected schedule, independent of the date the
 * calendar shows. TanStack dedupes the request between callers.
 */
export function useTodaySchedule() {
	const scheduleStore = useScheduleStore()
	const scheduleId = computed(() => scheduleStore.selectedSchedule?.id)
	const range = getAcademicYearRange(new Date())
	const start = computed(() =>
		scheduleStore.selectedSchedule ? Math.floor(range.start.getTime() / 1000) : undefined
	)
	const end = computed(() =>
		scheduleStore.selectedSchedule ? Math.floor(range.end.getTime() / 1000) : undefined
	)
	const { data, isLoading } = useScheduleQuery(scheduleId, start, end)
	const events = computed(() => data.value ?? [])
	const now = useNow({ scheduler: (update) => useIntervalFn(update, 30_000) })

	return { events, isLoading, now }
}
