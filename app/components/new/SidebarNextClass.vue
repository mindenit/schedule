<script setup lang="ts">
import { differenceInMinutes } from "date-fns"

const scheduleStore = useScheduleStore()
const linksStore = useLinksStore()
const filtersStore = useFiltersStore()
const { formatDate } = useEventFormatting()
const { trackEvent } = useAnalytics()
const { events, isLoading, now } = useTodaySchedule()

// Every class that shares the nearest start time: electives run in parallel.
const nextEvents = computed(() => mergeSame(nextEventsAfter(events.value, now.value)))

const heading = computed(() => {
	const first = nextEvents.value[0]?.[0]
	if (!first) return ""
	const minutes = differenceInMinutes(first.startedAt * 1000, now.value)
	if (minutes <= 0) return "Зараз триває"
	if (minutes < 60) return `Наступна пара через ${minutes} хв`
	if (minutes < 24 * 60)
		return `Наступна пара через ${Math.floor(minutes / 60)} год ${minutes % 60} хв`
	return `Наступна пара: ${formatDate(first.startedAt, "EEEEEE, d MMMM")}`
})

const links = computed(() =>
	nextEvents.value.flatMap(([e]) => linksStore.getLinks(e!.subject.id, e!.type))
)
</script>

<template>
	<ClientOnly>
		<MiSkeleton v-if="isLoading" animation="pulse" class="h-24 w-full shrink-0" />
		<section v-else class="flex flex-col gap-2" aria-label="Наступна пара">
			<template v-if="nextEvents.length">
				<h2 class="text-base font-semibold">{{ heading }}</h2>
				<AgendaItem v-for="entry in nextEvents" :key="entry[0]!.id" :events="entry" />
				<MiButton
					v-for="link in links"
					:key="link.id"
					:href="link.url"
					target="_blank"
					rel="noopener noreferrer"
					variant="tonal"
					size="sm"
					@click="trackEvent('link_opened')"
				>
					<AppIcon name="ph:link" />
					<span class="truncate">{{ link.name }}</span>
				</MiButton>
			</template>
			<p v-else class="text-fg-2 text-sm">
				{{
					!scheduleStore.selectedSchedule
						? "Оберіть розклад для перегляду пар"
						: filtersStore.hasActive
							? "За обраними фільтрами пар немає"
							: "Запланованих пар більше немає"
				}}
			</p>
		</section>
		<template #fallback>
			<MiSkeleton animation="pulse" class="h-24 w-full shrink-0" />
		</template>
	</ClientOnly>
</template>
