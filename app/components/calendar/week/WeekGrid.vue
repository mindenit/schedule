<script setup lang="ts">
import { format, isSameDay } from "date-fns"
import { uk } from "date-fns/locale"
import type { Schedule } from "@mindenit/nurekit"
import { CALENDAR_HOURS } from "~/constants/calendar"

interface Props {
	weekDays: Date[]
	groupedEventsByDay: Schedule[][][]
	tz: string
	/**
	 * Used to key EventRenderer instances so they remount on week changes.
	 * Pass the panel's anchor date timestamp.
	 */
	panelTime: number
	/**
	 * When false (incoming animation panel), EventBlock popovers and click
	 * handlers are suppressed. Markup stays pixel-identical to the live panel.
	 */
	interactive?: boolean
	/**
	 * Client-side "today" date to highlight the current day column header.
	 * null on SSR to avoid hydration mismatch.
	 */
	clientToday?: Date | null
	/**
	 * When true the Timeline is rendered inside the event grid.
	 * Only pass true on the current (interactive) panel.
	 */
	showTimeline?: boolean
}

const props = withDefaults(defineProps<Props>(), {
	interactive: true,
	clientToday: null,
	showTimeline: false,
})

// An empty Sunday gives its width to the working days, except on the day itself.
// The current design does so on phones only.
// False until mounted: the server renders seven columns and hydration has to match it.
const isMounted = useMounted()
const isPhone = useMediaQuery("(max-width: 767px)")
const days = computed(() => {
	const sunday = props.weekDays[6]
	const isEmpty = !props.groupedEventsByDay[6]?.length
	const isNow = sunday && props.clientToday && isSameDay(sunday, props.clientToday)
	return (isNewLayout.value || (isMounted.value && isPhone.value)) && isEmpty && !isNow
		? props.weekDays.slice(0, 6)
		: props.weekDays
})
const columns = computed(() => ({
	gridTemplateColumns: `repeat(${days.value.length}, minmax(0, 1fr))`,
}))

const { formatHour } = useEventFormatting()
const hours = CALENDAR_HOURS

const { isNewLayout } = storeToRefs(useSettingsStore())
</script>

<template>
	<div class="flex flex-1 flex-col lg:min-w-200">
		<!-- Day-name + date-number header -->
		<div
			role="row"
			class="relative z-20 mb-0.5 grid grid-cols-[18px_1fr] gap-0.5 md:mb-1
				md:grid-cols-[30px_1fr] md:gap-1 lg:grid-cols-[72px_1fr]"
		>
			<div
				class="bg-fill-1 rounded-r2 md:rounded-tl-r3 max-md:rounded-l-none"
				role="presentation"
			/>
			<div class="grid gap-0.5 lg:gap-1" :style="columns">
				<div
					v-for="(day, index) in days"
					:key="index"
					role="columnheader"
					:aria-label="capitalize(format(day, 'EEEE d MMMM', { locale: uk }))"
					class="bg-fill-1 text-fg-2 rounded-r2 md:last:rounded-tr-r3 flex flex-col
						items-center gap-0.5 py-1 text-center text-xs font-medium transition-colors
						duration-200 max-md:last:rounded-r-none lg:min-w-25 lg:gap-1 lg:py-2"
				>
					<!-- Mobile: single-letter initial (П В С Ч П С Н), sm: abbreviated, lg+: full name -->
					<span class="block text-[0.625rem] sm:hidden">
						{{ capitalize(format(day, "EEEEE", { locale: uk })) }}
					</span>
					<span class="hidden sm:block lg:hidden">
						{{ capitalize(format(day, "EEE", { locale: uk })) }}
					</span>
					<span class="hidden lg:block">
						{{ capitalize(format(day, "EEEE", { locale: uk })) }}
					</span>
					<span
						class="flex size-5 items-center justify-center rounded-full text-[0.625rem]
							font-semibold tabular-nums lg:size-7 lg:text-sm"
						:class="{
							'bg-acc text-acc-fg': clientToday && isSameDay(day, clientToday),
						}"
					>
						{{ format(day, "d") }}
					</span>
				</div>
			</div>
		</div>

		<!-- Hour gutter + event columns -->
		<div
			class="grid min-h-0 flex-1 grid-cols-[18px_1fr] gap-0.5 md:grid-cols-[30px_1fr] md:gap-1
				lg:grid-cols-[72px_1fr]"
		>
			<!-- Hour gutter -->
			<div
				class="rounded-r2 relative flex flex-col max-md:rounded-l-none"
				role="presentation"
			>
				<div
					v-for="(hour, index) in hours"
					:key="hour"
					class="bg-fill-1 first:rounded-tr-r2 md:first:rounded-tl-r2 md:last:rounded-b-r2
						relative flex-1"
					:class="{ 'md:rounded-bl-r3': index === hours.length - 1 }"
				>
					<div class="absolute -top-3 right-0.5 flex h-6 items-center lg:right-2">
						<span
							v-if="index !== 0"
							class="text-fg-2 text-[0.625rem] whitespace-nowrap lg:text-xs"
						>
							{{ formatHour(hour).slice(0, 2)
							}}<span class="max-md:hidden">{{ formatHour(hour).slice(2) }}</span>
						</span>
					</div>
				</div>
			</div>

			<!-- 7 day columns -->
			<div class="relative min-h-0 flex-1">
				<div role="grid" class="grid h-full gap-0.5 lg:gap-1" :style="columns">
					<div
						v-for="(day, dayIndex) in days"
						:key="day.getTime()"
						role="gridcell"
						:aria-label="format(day, 'd MMMM', { locale: uk })"
						class="relative lg:min-w-25"
					>
						<div
							class="rounded-r2 flex h-full flex-col gap-0.5 overflow-hidden
								max-md:rounded-b-none md:gap-1"
							:class="{ 'max-md:rounded-r-none': dayIndex === days.length - 1 }"
						>
							<div
								v-for="(hour, hourIndex) in hours"
								:key="hour"
								class="bg-card rounded-r1 relative flex-1
									max-md:last:rounded-b-none"
								:class="{
									'max-md:rounded-r-none': dayIndex === days.length - 1,
									'md:rounded-br-r3':
										dayIndex === days.length - 1 &&
										hourIndex === hours.length - 1,
								}"
							/>
						</div>
						<BigCalendarEventRenderer
							:key="`${panelTime}-${dayIndex}`"
							:grouped-events="groupedEventsByDay[dayIndex] ?? []"
							:day="day"
							:tz="tz"
							:interactive="interactive"
						/>
					</div>
				</div>
				<BigCalendarTimeline v-if="showTimeline" :week-days="days" />
			</div>
		</div>
	</div>
</template>
