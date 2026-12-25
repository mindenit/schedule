<script setup lang="ts">
import { storeToRefs } from "pinia"
import { format } from "date-fns"
import { uk } from "date-fns/locale"
import { VIEW_CONFIGS } from "~/constants/calendar"

const calendarStore = useCalendarStore()
const { selectedDate, view } = storeToRefs(calendarStore)
const { trackEvent } = useAnalytics()

// `capitalize` is auto-imported from `~/utils/strings`.

const title = computed(() => {
	const config = VIEW_CONFIGS[view.value as string] ?? VIEW_CONFIGS.default
	if (!config) return ""

	const dateToFormat =
		selectedDate.value instanceof Date ? selectedDate.value : new Date(selectedDate.value)

	const formatted = format(dateToFormat, config.format, { locale: uk })
	return config.capitalize ? capitalize(formatted) : formatted
})

function handlePrevious() {
	const newDate = navigateDate(selectedDate.value, view.value, "previous")
	// Set direction before date so views can read it on the same tick.
	calendarStore.setNavigationDirection("right")
	calendarStore.setSelectedDate(newDate)
	trackEvent("date_navigated", { direction: "prev", view: view.value, source: "button" })
}

function handleNext() {
	const newDate = navigateDate(selectedDate.value, view.value, "next")
	// Set direction before date so views can read it on the same tick.
	calendarStore.setNavigationDirection("left")
	calendarStore.setSelectedDate(newDate)
	trackEvent("date_navigated", { direction: "next", view: view.value, source: "button" })
}
</script>

<template>
	<div class="flex min-w-0 items-center gap-1 md:gap-3">
		<span class="min-w-0 truncate text-sm font-semibold whitespace-nowrap md:text-lg">
			{{ title }}
		</span>

		<MiLinkedButtons label="Навігація за датою" class="shrink-0">
			<MiTooltip>
				<MiTooltipTrigger>
					<MiButton
						variant="outline"
						icon
						aria-label="Попередній"
						@click="handlePrevious"
					>
						<AppIcon name="ph:caret-left" />
					</MiButton>
				</MiTooltipTrigger>
				<MiTooltipContent>
					Попередній період <span class="mi-tooltip__key">←</span>
				</MiTooltipContent>
			</MiTooltip>

			<BigCalendarTodayButton />

			<MiTooltip>
				<MiTooltipTrigger>
					<MiButton variant="outline" icon aria-label="Наступний" @click="handleNext">
						<AppIcon name="ph:caret-right" />
					</MiButton>
				</MiTooltipTrigger>
				<MiTooltipContent>
					Наступний період <span class="mi-tooltip__key">→</span>
				</MiTooltipContent>
			</MiTooltip>
		</MiLinkedButtons>
	</div>
</template>
