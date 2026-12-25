<script setup lang="ts">
// CalendarDay is the payload type from v-calendar's @dayclick event.
// We define a local interface instead of importing from v-calendar internals
// (the package's dist/types path is not guaranteed stable).
interface CalendarDay {
	date: Date
	[key: string]: unknown
}

const calendarStore = useCalendarStore()
const { trackEvent } = useAnalytics()

const onDayClick = (day: CalendarDay) => {
	calendarStore.setView("day")
	calendarStore.setSelectedDate(day.date)
	trackEvent("view_changed", { view: "day", source: "sidebar_calendar" })
}

// v-calendar's AttributeConfig type doesn't exactly match our runtime API shape;
// cast to object[] to satisfy the :attributes binding without using `any`.
const selectedAttributes = computed(
	() =>
		[
			{
				key: "selected",
				highlight: { fillMode: "solid" },
				dates: calendarStore.selectedDate,
			},
		] as object[]
)

const initialPage = computed(() => ({
	month: calendarStore.selectedDate.getMonth() + 1,
	year: calendarStore.selectedDate.getFullYear(),
}))

const calendarEl = useTemplateRef<HTMLElement>("calendarEl")

// initialPage is read once, so later date changes have to move the calendar.
const vcalendar = useTemplateRef<{ move: (page: { month: number; year: number }) => void }>(
	"vcalendar"
)
watch(initialPage, (page) => vcalendar.value?.move(page))

function labelVCalendarNavButtons(root: HTMLElement) {
	const prev = root.querySelector<HTMLElement>(".vc-prev")
	const next = root.querySelector<HTMLElement>(".vc-next")
	if (prev && !prev.getAttribute("aria-label"))
		prev.setAttribute("aria-label", "Попередній місяць")
	if (next && !next.getAttribute("aria-label"))
		next.setAttribute("aria-label", "Наступний місяць")
}

onMounted(() => {
	const root = calendarEl.value
	if (!root) return

	labelVCalendarNavButtons(root)

	const observer = new MutationObserver(() => labelVCalendarNavButtons(root))
	observer.observe(root, { childList: true, subtree: true })

	onUnmounted(() => observer.disconnect())
})
</script>

<template>
	<ClientOnly>
		<div ref="calendarEl">
			<VCalendar
				ref="vcalendar"
				expanded
				trim-weeks
				locale="uk"
				class="sidebar-calendar"
				:is-dark="$colorMode.value === 'dark'"
				:attributes="selectedAttributes"
				:initial-page="initialPage"
				@dayclick="onDayClick"
			/>
		</div>
		<template #fallback>
			<MiSkeleton animation="pulse" class="h-[286px] w-[280px]" />
		</template>
	</ClientOnly>
</template>

<style>
.sidebar-calendar.vc-container {
	--vc-font-family: var(--font-sans);
	--vc-font-bold: 600;
	--vc-font-semibold: 600;
	--vc-bg: var(--card-bg);
	--vc-color: var(--fg-1);
	--vc-border: var(--line);
	--vc-hover-bg: var(--fill-1);
	--vc-focus-ring: 0 0 0 2px var(--acc-focus);
	--vc-weekday-color: var(--fg-2);
	--vc-header-title-color: var(--fg-1);
	--vc-header-arrow-color: var(--fg-2);
	--vc-header-arrow-hover-bg: var(--fill-1);
	--vc-popover-content-color: var(--fg-1);
	--vc-popover-content-bg: var(--popover-bg);
	--vc-popover-content-border: var(--line);
	--vc-nav-hover-bg: var(--fill-1);
	--vc-nav-title-color: var(--fg-1);
	--vc-nav-item-active-color: var(--acc-fg);
	--vc-nav-item-active-bg: var(--acc-bg);
	--vc-nav-item-current-color: var(--acc-text);

	width: 100%;
	border-radius: var(--R3);
}

.sidebar-calendar .vc-attr {
	--vc-content-color: var(--acc-text);
	--vc-highlight-solid-bg: var(--acc-bg);
	--vc-highlight-solid-content-color: var(--acc-fg);
}

.sidebar-calendar .vc-title {
	font-size: 14px;
	text-transform: capitalize;
}

.sidebar-calendar :is(.vc-day, .vc-day-content, .vc-highlight) {
	width: 34px;
	height: 34px;
	border-radius: var(--R2);
}

.sidebar-calendar :is(.vc-arrow, .vc-nav-arrow, .vc-nav-item) {
	border-radius: var(--R2);
}
</style>
