<script setup lang="ts">
const open = defineModel<boolean>("open", { required: true })
</script>

<template>
	<MiDialog
		v-model:open="open"
		title="Клавіатурні скорочення"
		description="Швидка навігація по календарю"
	>
		<div class="flex flex-col gap-1">
			<div
				v-for="shortcut in KEYBOARD_SHORTCUTS"
				:key="shortcut.key"
				class="flex items-center justify-between gap-4 py-1.5"
			>
				<span class="text-sm">{{ shortcut.label }}</span>
				<span class="mi-kbd-group">
					<MiKbd v-for="k in shortcut.keys" :key="k">{{ k }}</MiKbd>
				</span>
			</div>
		</div>
		<p class="text-muted-foreground mt-4 text-center text-xs">
			Скорочення не працюють, коли відкрито діалог
		</p>
	</MiDialog>
</template>
