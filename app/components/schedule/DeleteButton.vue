<script setup lang="ts">
import { storeToRefs } from "pinia"
import { getScheduleIcon, getScheduleTypeLabel } from "~/constants/schedule"

const scheduleStore = useScheduleStore()
const { selectedSchedule, isInitialized, allSchedules } = storeToRefs(scheduleStore)
const { trackEvent } = useAnalytics()

// Wait for the store to hydrate from localStorage before enabling the button.
const hasActiveSchedule = computed(() => isInitialized.value && !!selectedSchedule.value)

// Move focus to the Delete button when the dialog opens so Enter confirms deletion.
// MiAlertDialog focuses Cancel in the same event, hence the tick.
const onOpenAutoFocus = async (e: Event) => {
	const panel = e.target as HTMLElement
	await nextTick()
	panel.querySelector<HTMLElement>(".mi-btn--danger")?.focus()
}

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
		title="Видалити розклад"
		description="Ви впевнені, що хочете видалити цей розклад зі збережених?"
		confirm-label="Видалити"
		destructive
		@open-auto-focus="onOpenAutoFocus"
		@confirm="removeActiveSchedule"
	>
		<template #trigger>
			<MiButton
				icon
				variant="danger"
				:disabled="!hasActiveSchedule"
				aria-label="Видалити розклад"
			>
				<AppIcon name="lucide:trash" />
			</MiButton>
		</template>
		<div v-if="selectedSchedule" class="bg-muted rounded-lg p-4">
			<div class="flex items-center gap-3">
				<AppIcon
					:name="getScheduleIcon(selectedSchedule.type)"
					class="text-muted-foreground shrink-0"
				/>

				<div>
					<p class="font-medium">{{ selectedSchedule.name }}</p>
					<p class="text-muted-foreground text-sm">
						{{ getScheduleTypeLabel(selectedSchedule.type) }}
					</p>
				</div>
			</div>
		</div>
	</MiAlertDialog>
</template>
