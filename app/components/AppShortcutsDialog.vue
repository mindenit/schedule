<script setup lang="ts">
const open = defineModel<boolean>("open", { required: true })
</script>

<template>
	<MiDialog v-model:open="open" description="Швидка навігація по календарю">
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon name="ph:keyboard" />
				Клавіатурні скорочення
			</span>
		</template>

		<MiList as="ul">
			<MiListRow v-for="shortcut in KEYBOARD_SHORTCUTS" :key="shortcut.key" as="li" compact>
				<span class="mi-list__text">
					<span class="mi-list__title">{{ shortcut.label }}</span>
				</span>
				<span class="mi-kbd-group">
					<MiKbd v-for="k in shortcut.keys" :key="k">{{ k }}</MiKbd>
				</span>
			</MiListRow>
		</MiList>
		<p class="text-fg-2 mt-4 text-center text-xs">
			Скорочення не працюють, коли відкрито діалог
		</p>
	</MiDialog>
</template>
