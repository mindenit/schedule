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
		<!-- Desktop sidebar card -->
		<MiAlert
			v-if="isVisible && variant === 'card'"
			tone="warn"
			:heading="selectedSchedule?.name"
		>
			<template #icon><AppIcon name="lucide:link" /></template>
			Відкрито за посиланням — не збережено до вашого списку
			<template #actions>
				<MiButton size="sm" variant="ghost" @click="dismiss">Не зберігати</MiButton>
				<MiButton size="sm" variant="primary" @click="save">Зберегти до списку</MiButton>
			</template>
		</MiAlert>

		<!-- Mobile top banner -->
		<div
			v-else-if="isVisible && variant === 'banner'"
			class="bg-warn-soft flex items-center gap-3 px-4 py-2 text-sm"
			role="status"
		>
			<AppIcon name="lucide:link" class="text-muted-foreground shrink-0" aria-hidden="true" />
			<span class="min-w-0 flex-1 leading-tight">
				<strong class="text-foreground block truncate">{{ selectedSchedule?.name }}</strong>
				<span class="text-muted-foreground text-xs">не збережено до списку</span>
			</span>
			<MiButton variant="primary" size="sm" class="shrink-0" @click="save">Зберегти</MiButton>
			<MiButton
				icon
				size="sm"
				variant="ghost"
				class="shrink-0"
				aria-label="Закрити"
				@click="dismiss"
			>
				<AppIcon name="lucide:x" size="3.5" aria-hidden="true" />
			</MiButton>
		</div>
	</Transition>
</template>
