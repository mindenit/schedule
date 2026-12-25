<script setup lang="ts">
import { getScheduleIcon, getScheduleTypeLabel } from "~/constants/schedule"
import { isResolvingUrl } from "~/composables/useUrlState"

const scheduleStore = useScheduleStore()
const { trackEvent } = useAnalytics()

const isLoading = computed(() => !scheduleStore.isInitialized || isResolvingUrl.value)

const selectedValue = computed({
	get: () => {
		return isLoading.value
			? undefined
			: scheduleStore.selectedSchedule
				? `${scheduleStore.selectedSchedule.type}-${scheduleStore.selectedSchedule.id}`
				: undefined
	},
	set: (value: string | undefined) => {
		if (value) {
			const schedule = scheduleStore.allSchedules.find((s) => `${s.type}-${s.id}` === value)
			if (schedule) {
				scheduleStore.selectSchedule(schedule)
				trackEvent("schedule_switched", {
					type: schedule.type,
					total_schedules: scheduleStore.allSchedules.length,
				})
			}
		}
	},
})
</script>

<template>
	<MiDropdown
		v-model="selectedValue"
		:disabled="isLoading"
		:placeholder="isLoading ? 'Завантаження...' : 'Оберіть розклад'"
		aria-label="Вибір розкладу"
	>
		<template #value>
			<span v-if="scheduleStore.selectedSchedule" class="flex items-center gap-2">
				<AppIcon
					:name="getScheduleIcon(scheduleStore.selectedSchedule.type)"
					class="shrink-0"
				/>
				<span class="truncate">{{ scheduleStore.selectedSchedule.name }}</span>
			</span>
		</template>
		<MiDropdownItem
			v-for="schedule in scheduleStore.allSchedules"
			:key="`${schedule.type}-${schedule.id}`"
			:value="`${schedule.type}-${schedule.id}`"
		>
			{{ schedule.name }}
			<template #tail>{{ getScheduleTypeLabel(schedule.type) }}</template>
		</MiDropdownItem>
		<template v-if="!scheduleStore.allSchedules.length" #empty>
			Немає доданих розкладів
		</template>
	</MiDropdown>
</template>
