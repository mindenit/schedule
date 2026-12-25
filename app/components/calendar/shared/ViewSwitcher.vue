<script setup lang="ts">
import { storeToRefs } from "pinia"
import type { TCalendarView } from "~/types/calendar"
import { VIEW_OPTIONS } from "~/constants/calendar"

interface Props {
	variant?: "default" | "iconOnly"
}

withDefaults(defineProps<Props>(), { variant: "default" })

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
	<MiMenu>
		<MiMenuTrigger>
			<MiButton
				v-if="variant === 'iconOnly'"
				variant="ghost"
				icon
				:aria-label="`Вид: ${viewLabel}`"
			>
				<AppIcon name="ph:squares-four" />
			</MiButton>
			<MiButton
				v-else
				variant="outline"
				class="min-w-28 justify-between"
				:aria-label="`Вид: ${viewLabel}`"
			>
				{{ viewLabel }}
				<AppIcon name="ph:caret-down" size="3.5" />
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
</template>
