<script setup lang="ts">
import type { Schedule } from "@mindenit/nurekit"
import { CALENDAR_HOURS } from "~/constants/calendar"

interface Props {
	/** Pre-grouped events for a single day column (day view) or one column per element (week view). */
	groupedEvents: Schedule[][]
	/** The calendar day this panel represents — passed through to EventRenderer. */
	day: Date
	/** IANA timezone string for event positioning. */
	tz: string
	/**
	 * When false (incoming animation panel), EventBlock popovers and click handlers
	 * are suppressed. Markup and sizing stay identical for smooth animation.
	 */
	interactive?: boolean
	/**
	 * When true the current-time Timeline is rendered inside the panel.
	 * Only pass true on the live (current) day-view panel.
	 */
	showTimeline?: boolean
	/**
	 * Unique key for EventRenderer — used when the parent renders multiple panels
	 * and needs to force a re-mount on date change (e.g. DayView after navigation).
	 */
	rendererKey?: string | number
	/**
	 * When true, simultaneous events always render as individual blocks (no chips).
	 * Pass true in DayView where the wide single column makes chips unnecessary.
	 */
	disableChips?: boolean
	/**
	 * When true, EventBlock renders extra detail lines (time, auditorium, teacher).
	 * Use in DayView where blocks are wide and tall enough to show this comfortably.
	 */
	detailed?: boolean
}

withDefaults(defineProps<Props>(), {
	interactive: true,
	showTimeline: false,
	rendererKey: undefined,
	disableChips: false,
	detailed: false,
})

const { formatHour } = useEventFormatting()
const hours = CALENDAR_HOURS
</script>

<template>
	<!--
		Single time-grid panel: hour-gutter on the left + event-grid on the right.
		Shared by DayView (one instance) and WeekView (one column per day).
		The parent is responsible for the outer motion.div and absolute positioning.
	-->
	<div class="flex min-h-0 flex-1 gap-0.5 md:gap-1">
		<!-- Hour gutter -->
		<div class="relative flex w-4.5 shrink-0 flex-col md:w-18">
			<div
				v-for="(hour, index) in hours"
				:key="hour"
				class="bg-fill-1 first:rounded-tr-r2 md:first:rounded-tl-r2 md:last:rounded-b-r2
					relative flex flex-1 items-start justify-end pr-0.5 md:pr-2"
			>
				<span v-if="index !== 0" class="text-fg-2 text-[0.625rem] md:text-xs">
					{{ formatHour(hour).slice(0, 2)
					}}<span class="max-md:hidden">{{ formatHour(hour).slice(2) }}</span>
				</span>
			</div>
		</div>

		<!-- Event grid -->
		<div class="relative flex-1">
			<div
				class="rounded-r2 flex h-full flex-col gap-0.5 overflow-hidden max-md:rounded-r-none
					max-md:rounded-b-none md:gap-1"
			>
				<div
					v-for="hour in hours"
					:key="hour"
					class="bg-card rounded-r1 relative flex-1 max-md:rounded-r-none
						max-md:last:rounded-b-none"
				/>
			</div>
			<div class="absolute inset-0">
				<BigCalendarEventRenderer
					:key="rendererKey"
					:grouped-events="groupedEvents"
					:day="day"
					:tz="tz"
					:interactive="interactive"
					:disable-chips="disableChips"
					:detailed="detailed"
				/>
			</div>
			<BigCalendarTimeline v-if="showTimeline" />
		</div>
	</div>
</template>
