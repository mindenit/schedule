<script setup lang="ts">
import { storeToRefs } from "pinia"
import { getScheduleIcon, getScheduleTypeLabel } from "~/constants/schedule"

const scheduleStore = useScheduleStore()
const { selectedSchedule, allSchedules } = storeToRefs(scheduleStore)
const { trackEvent } = useAnalytics()

const isOpen = defineModel<boolean>("open", { default: false })

const removeActiveSchedule = () => {
	if (selectedSchedule.value) {
		const removed = selectedSchedule.value
		scheduleStore.removeSchedule(removed.id)
		trackEvent("schedule_removed", {
			type: removed.type,
			total_remaining: allSchedules.value.length,
		})
		toast.info("Розклад видалено", {
			description: `«${removed.name}» більше не відстежується`,
		})
	}
}
</script>

<template>
	<MiAlertDialog
		v-model:open="isOpen"
		title="Видалити розклад"
		description="Ви впевнені, що хочете видалити цей розклад зі збережених?"
		confirm-label="Видалити"
		destructive
		initial-focus="confirm"
		@confirm="removeActiveSchedule"
	>
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon name="ph:warning" class="text-danger" />
				Видалити розклад
			</span>
		</template>

		<div v-if="selectedSchedule" class="bg-fill-1 rounded-r3 p-4">
			<div class="flex items-center gap-3">
				<AppIcon
					:name="getScheduleIcon(selectedSchedule.type)"
					class="text-fg-2 shrink-0"
				/>

				<div>
					<p class="font-medium">{{ selectedSchedule.name }}</p>
					<p class="text-fg-2 text-sm">
						{{ getScheduleTypeLabel(selectedSchedule.type) }}
					</p>
				</div>
			</div>
		</div>
	</MiAlertDialog>
</template>
