<script setup lang="ts">
const { trackEvent } = useAnalytics()

const isOpen = useState(DIALOG_KEYS.settings, () => false)

function onOpenChange(open: boolean) {
	isOpen.value = open
	if (open) trackEvent("settings_opened")
}
</script>

<template>
	<MiDialog
		:open="isOpen"
		size="lg"
		title="Налаштування"
		description="Керуйте розкладами, посиланнями та зовнішнім виглядом"
		@update:open="onOpenChange"
	>
		<template #trigger>
			<MiButton icon variant="ghost" aria-label="Налаштування">
				<AppIcon name="lucide:settings" />
			</MiButton>
		</template>
		<SettingsMainView />
	</MiDialog>
</template>
