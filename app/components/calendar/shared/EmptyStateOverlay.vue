<script setup lang="ts">
interface Props {
	show: boolean
	icon?: string
	title?: string
	description?: string
	/** End of the viewed period: offers a jump to the first class after it. */
	after?: Date
}

const props = withDefaults(defineProps<Props>(), {
	icon: "ph:calendar-x",
	title: "Немає пар",
	description: "Немає запланованих занять",
	after: undefined,
})

const filtersStore = useFiltersStore()
const { trackEvent } = useAnalytics()
const calendarStore = useCalendarStore()
const { formatDate } = useEventFormatting()

const next = computed(() =>
	props.after ? nextEventsAfter(calendarStore.allEvents, props.after)[0] : undefined
)

function jumpToNext() {
	if (!next.value) return
	calendarStore.setSelectedDate(new Date(next.value.startedAt * 1000))
	trackEvent("date_navigated", {
		direction: "next",
		view: calendarStore.view,
		source: "button",
	})
}

function resetFilters() {
	filtersStore.clearAll()
	trackEvent("empty_state_filters_reset")
	toast.info("Фільтри скинуто")
}
</script>

<template>
	<Transition
		enter-active-class="transition-opacity duration-300 ease-out"
		enter-from-class="opacity-0"
		enter-to-class="opacity-100"
		leave-active-class="transition-opacity duration-200 ease-in"
		leave-from-class="opacity-100"
		leave-to-class="opacity-0"
	>
		<div
			v-if="show"
			class="bg-win/70 pointer-events-none absolute inset-0 flex items-center justify-center
				backdrop-blur-sm"
		>
			<MiCard flush class="shadow-el2 pointer-events-auto mx-4">
				<MiEmptyState :heading="title" :heading-level="2">
					<template #icon><AppIcon :name="icon" size="xl" /></template>
					{{ description }}
					<template v-if="next || filtersStore.hasActive" #actions>
						<MiButton v-if="next" size="sm" variant="primary" @click="jumpToNext">
							Наступна пара: {{ formatDate(next.startedAt, "EEEEEE, d MMMM") }}
						</MiButton>
						<MiButton
							v-if="filtersStore.hasActive"
							size="sm"
							variant="outline"
							@click="resetFilters"
						>
							<AppIcon name="ph:arrow-counter-clockwise" />
							Скинути фільтри
						</MiButton>
					</template>
				</MiEmptyState>
			</MiCard>
		</div>
	</Transition>
</template>
