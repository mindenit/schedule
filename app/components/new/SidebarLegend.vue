<script setup lang="ts">
import { EVENT_TYPE_COLORS } from "~/constants/calendar"
import { FILTERS_LESSON_TYPES } from "~/constants/filters"
import type { TEventType } from "~/types/calendar"

const scheduleStore = useScheduleStore()
const filtersStore = useFiltersStore()
</script>

<template>
	<ClientOnly>
		<div
			v-if="scheduleStore.selectedSchedule"
			role="group"
			aria-label="Типи занять: фільтр"
			class="flex shrink-0 flex-wrap gap-1"
		>
			<MiChip
				v-for="type in FILTERS_LESSON_TYPES"
				:key="type.id"
				size="sm"
				:title="type.name"
				:aria-label="type.name"
				:pressed="filtersStore.isActive('lessonTypes', type.id)"
				@click="filtersStore.toggle('lessonTypes', type.id)"
			>
				<span
					aria-hidden="true"
					class="event-mark inline-block size-2.5 rounded-full"
					:class="EVENT_TYPE_COLORS[type.id as TEventType]"
				/>
				{{ type.id }}
			</MiChip>
		</div>
	</ClientOnly>
</template>
