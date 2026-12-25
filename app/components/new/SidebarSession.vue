<script setup lang="ts">
import { differenceInCalendarDays } from "date-fns"

const { events, now } = useTodaySchedule()

const exams = computed(() => sessionEvents(events.value, now.value))

function daysLeft(startedAt: number) {
	const days = differenceInCalendarDays(startedAt * 1000, now.value)
	if (days <= 0) return "сьогодні"
	if (days === 1) return "завтра"
	return `за ${days} ${pluralUk(days, "день", "дні", "днів")}`
}
</script>

<template>
	<ClientOnly>
		<section v-if="exams.length" class="flex flex-col gap-1" aria-label="Сесія">
			<h2 class="text-base font-semibold">Сесія</h2>
			<ul>
				<li v-for="entry in exams" :key="entry[0]!.id">
					<AgendaItem
						:events="entry"
						:note="`${entry[0]!.type} · ${daysLeft(entry[0]!.startedAt)}`"
					/>
				</li>
			</ul>
		</section>
	</ClientOnly>
</template>
