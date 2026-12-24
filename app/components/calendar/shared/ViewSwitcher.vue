<script setup lang="ts">
import { storeToRefs } from "pinia"
import type { TCalendarView } from "~/types/calendar"
import { VIEW_OPTIONS } from "~/constants/calendar"

interface Props {
	variant?: "default" | "iconOnly"
}

const props = withDefaults(defineProps<Props>(), { variant: "default" })

const calendarStore = useCalendarStore()
const { view } = storeToRefs(calendarStore)
const { trackEvent } = useAnalytics()

const viewLabel = computed(
	() => VIEW_OPTIONS.find((o) => o.value === view.value)?.label ?? "Місяць"
)

function updateView(newView: unknown) {
	if (typeof newView === "string" && newView) {
		calendarStore.setView(newView as TCalendarView)
		trackEvent("view_changed", { view: newView as TCalendarView, source: "switcher" })
	}
}
</script>

<template>
	<MiMenu v-if="props.variant === 'iconOnly'">
		<MiMenuTrigger>
			<MiButton variant="ghost" icon :aria-label="`Вид: ${viewLabel}`">
				<AppIcon name="lucide:layout-grid" />
			</MiButton>
		</MiMenuTrigger>
		<MiMenuContent align="end" class="min-w-40">
			<MiMenuRadioGroup
				:model-value="view"
				aria-label="Вид календаря"
				@update:model-value="updateView"
			>
				<MiMenuRadioItem
					v-for="option in VIEW_OPTIONS"
					:key="option.value"
					:value="option.value"
				>
					{{ option.label }}
				</MiMenuRadioItem>
			</MiMenuRadioGroup>
		</MiMenuContent>
	</MiMenu>

	<MiDropdown
		v-else
		:model-value="view"
		class="w-auto"
		aria-label="Вид календаря"
		@update:model-value="updateView"
	>
		<MiDropdownItem v-for="option in VIEW_OPTIONS" :key="option.value" :value="option.value">
			{{ option.label }}
		</MiDropdownItem>
	</MiDropdown>
</template>
