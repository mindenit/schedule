<script setup lang="ts">
interface Props {
	variant?: "banner" | "card"
}

withDefaults(defineProps<Props>(), { variant: "banner" })

const scheduleStore = useScheduleStore()
const { isEphemeralActive, selectedSchedule } = storeToRefs(scheduleStore)
const { trackEvent } = useAnalytics()

// Dismissed flag is session-scoped: persists across navigations within the same
// tab but resets on a fresh page load — so a new shared URL always shows the banner.
const isDismissed = useSessionStorage("ephemeral-banner-dismissed", false)

const isVisible = computed(() => isEphemeralActive.value && !isDismissed.value)

// Reset dismissed state whenever a new ephemeral schedule is loaded
// (user opens a different shared link in the same tab).
watch(
	() => selectedSchedule.value?.id,
	() => {
		isDismissed.value = false
	}
)

function save() {
	if (!selectedSchedule.value) return
	scheduleStore.addSchedule(selectedSchedule.value)
	trackEvent("schedule_added", { type: selectedSchedule.value.type })
}

function dismiss() {
	isDismissed.value = true
}
</script>

<template>
	<Transition
		enter-active-class="transition-[transform,opacity] duration-300 ease-out"
		enter-from-class="-translate-y-2 opacity-0"
		enter-to-class="translate-y-0 opacity-100"
		leave-active-class="transition-[transform,opacity] duration-200 ease-in"
		leave-from-class="translate-y-0 opacity-100"
		leave-to-class="-translate-y-2 opacity-0"
	>
		<MiAlert
			v-if="isVisible"
			tone="warn"
			role="status"
			:class="{ 'rounded-none': variant === 'banner' }"
			:heading="selectedSchedule?.name"
		>
			<template #icon><AppIcon name="ph:link" /></template>
			не збережено до списку
			<template #actions>
				<MiButton variant="primary" size="sm" @click="save">Зберегти</MiButton>
				<MiButton icon size="sm" variant="ghost" aria-label="Закрити" @click="dismiss">
					<AppIcon name="ph:x" />
				</MiButton>
			</template>
		</MiAlert>
	</Transition>
</template>
