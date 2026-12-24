<script setup lang="ts">
interface Props {
	variant: "sidebar" | "fab"
}

defineProps<Props>()

const isDialogOpen = useState(DIALOG_KEYS.scheduleAdd, () => false)
</script>

<template>
	<MiButton
		v-if="variant === 'sidebar'"
		variant="primary"
		class="min-w-0 flex-1"
		@click="isDialogOpen = true"
	>
		<AppIcon name="lucide:plus" /> Додати розклад
	</MiButton>

	<MiButton
		v-else
		variant="primary"
		class="rounded-r4 shadow-el2 [--mi-btn-height:48px]"
		icon
		aria-label="Додати розклад"
		@click="isDialogOpen = true"
	>
		<AppIcon name="lucide:plus" size="lg" />
	</MiButton>
</template>
