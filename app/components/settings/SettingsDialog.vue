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
		description="Керуйте розкладами, посиланнями та зовнішнім виглядом"
		@update:open="onOpenChange"
	>
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon name="ph:gear" />
				Налаштування
			</span>
		</template>

		<template #trigger>
			<MiTooltip
				><MiTooltipTrigger>
					<MiButton icon variant="ghost" aria-label="Налаштування">
						<AppIcon name="ph:gear" />
					</MiButton> </MiTooltipTrigger
				><MiTooltipContent>Налаштування</MiTooltipContent></MiTooltip
			>
		</template>
		<SettingsMainView />
	</MiDialog>
</template>
