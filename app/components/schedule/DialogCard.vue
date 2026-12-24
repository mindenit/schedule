<script setup lang="ts">
import { SCHEDULE_ICONS } from "~/constants/schedule"
import type { ScheduleTabType } from "~/types/schedule"

interface Props {
	id: number
	name: string
	icon: ScheduleTabType
}

const props = defineProps<Props>()

const icon = computed(() => {
	return SCHEDULE_ICONS[props.icon]
})
</script>

<template>
	<div
		class="bg-card border-line group rounded-r3 relative mb-2 cursor-pointer border p-4
			transition-colors last:mb-0"
	>
		<div class="flex items-center gap-3">
			<div
				class="bg-acc-soft text-acc-text rounded-r3 flex size-10 items-center
					justify-center"
			>
				<AppIcon :name="icon!" />
			</div>

			<h3 class="text-fg-1 text-lg font-semibold">{{ name }}</h3>
		</div>
	</div>
</template>
