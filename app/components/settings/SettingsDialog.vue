<script setup lang="ts">
const isOpen = useState(DIALOG_KEYS.settings, () => false)
</script>

<template>
	<MiDialog
		v-model:open="isOpen"
		size="lg"
		description="Керуйте розкладами, посиланнями та зовнішнім виглядом"
	>
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon name="ph:gear" />
				Налаштування
			</span>
		</template>

		<SettingsMainView />
	</MiDialog>
</template>
