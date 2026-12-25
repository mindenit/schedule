<script setup lang="ts">
const { events, now } = useTodaySchedule()
const { formatDate, formatTime } = useEventFormatting()

const days = computed(() => {
	const byDay = new Map<string, ReturnType<typeof laterEvents>>()
	for (const entry of laterEvents(events.value, now.value, 6)) {
		const day = capitalize(formatDate(entry[0]!.startedAt, "EEEEEE, d MMMM"))
		byDay.set(day, [...(byDay.get(day) ?? []), entry])
	}
	return [...byDay]
})
</script>

<template>
	<ClientOnly>
		<section v-if="days.length" class="flex flex-col gap-1" aria-label="Далі за розкладом">
			<h2 class="text-base font-semibold">Далі за розкладом</h2>
			<div v-for="[day, dayEvents] in days" :key="day">
				<h3 class="text-fg-2 px-2 pt-1 text-xs font-medium">{{ day }}</h3>
				<ul>
					<li v-for="entry in dayEvents" :key="entry[0]!.id">
						<AgendaItem :events="entry" :note="formatTime(entry[0]!.startedAt)" />
					</li>
				</ul>
			</div>
		</section>
	</ClientOnly>
</template>
