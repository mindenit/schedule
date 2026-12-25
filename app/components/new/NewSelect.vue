<script setup lang="ts">
import { getScheduleIcon, getScheduleTypeLabel } from "~/constants/schedule"
import { isResolvingUrl } from "~/composables/useUrlState"

const scheduleStore = useScheduleStore()
const { trackEvent } = useAnalytics()

const isLoading = computed(() => !scheduleStore.isInitialized || isResolvingUrl.value)

const isAddOpen = useState(DIALOG_KEYS.scheduleAdd, () => false)
const isDeleteOpen = ref(false)

const scheduleKey = (s: { type: string; id: number | string }) => `${s.type}-${s.id}`

const selectedValue = computed(() =>
	!isLoading.value && scheduleStore.selectedSchedule
		? scheduleKey(scheduleStore.selectedSchedule)
		: ""
)

function select(value: unknown) {
	const schedule = scheduleStore.allSchedules.find((s) => scheduleKey(s) === value)
	if (!schedule) return
	scheduleStore.selectSchedule(schedule)
	trackEvent("schedule_switched", {
		type: schedule.type,
		total_schedules: scheduleStore.allSchedules.length,
	})
}
</script>

<template>
	<MiMenu>
		<MiMenuTrigger>
			<MiButton
				variant="outline"
				class="w-full min-w-0 justify-between"
				:disabled="isLoading"
				:aria-label="`Розклад: ${scheduleStore.selectedSchedule?.name ?? 'не обрано'}`"
			>
				<span class="flex min-w-0 items-center gap-2">
					<AppIcon
						v-if="scheduleStore.selectedSchedule"
						:name="getScheduleIcon(scheduleStore.selectedSchedule.type)"
						class="shrink-0"
					/>
					<span class="truncate normal-nums">
						{{
							isLoading
								? "Завантаження..."
								: (scheduleStore.selectedSchedule?.name ?? "Оберіть розклад")
						}}
					</span>
				</span>
				<AppIcon name="ph:caret-down" size="3.5" class="shrink-0" />
			</MiButton>
		</MiMenuTrigger>
		<MiMenuContent align="start">
			<MiMenuRadioGroup
				v-if="scheduleStore.allSchedules.length"
				:model-value="selectedValue"
				aria-label="Вибір розкладу"
				@update:model-value="select"
			>
				<MiMenuRadioItem
					v-for="schedule in scheduleStore.allSchedules"
					:key="scheduleKey(schedule)"
					:value="scheduleKey(schedule)"
				>
					{{ schedule.name }}
					<template #tail>{{ getScheduleTypeLabel(schedule.type) }}</template>
				</MiMenuRadioItem>
			</MiMenuRadioGroup>
			<MiMenuSeparator v-if="scheduleStore.allSchedules.length" />
			<MiMenuItem @select="isAddOpen = true">
				<template #leading><AppIcon name="ph:plus" /></template>
				Додати розклад
			</MiMenuItem>
			<MiMenuItem v-if="scheduleStore.selectedSchedule" danger @select="isDeleteOpen = true">
				<template #leading><AppIcon name="ph:trash" /></template>
				Видалити розклад
			</MiMenuItem>
		</MiMenuContent>
	</MiMenu>
	<NewDeleteDialog v-model:open="isDeleteOpen" />
</template>
