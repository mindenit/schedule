<script setup lang="ts">
const isMenuOpen = ref(false)
// The dialogs live in app.vue, so the menu would stay open under them.
const isSettingsOpen = useState(DIALOG_KEYS.settings, () => false)
const isAuthorsOpen = useState(DIALOG_KEYS.authors, () => false)
watch([isSettingsOpen, isAuthorsOpen], ([settings, authors]) => {
	if (settings || authors) isMenuOpen.value = false
})
</script>

<template>
	<div
		class="bg-fill-1 rounded-b-r3 mb-0.5 flex w-full items-center gap-0.5 px-1 py-2 md:hidden
			[&_button]:size-8 [&_button_svg]:size-3.5"
	>
		<MiSheet v-model:open="isMenuOpen" side="left" title="Меню">
			<template #trigger>
				<MiButton variant="ghost" icon class="shrink-0" aria-label="Відкрити меню">
					<AppIcon name="ph:list" />
				</MiButton>
			</template>
			<TheSidebar :show-add-dialog="false" />
		</MiSheet>

		<div class="min-w-0 flex-1 overflow-hidden">
			<BigCalendarDateNavigator />
		</div>

		<div class="flex shrink-0 items-center gap-1">
			<FiltersDialog variant="ghost" />
			<BigCalendarViewSwitcher variant="iconOnly" />
			<ThemeSwitcher />
		</div>
	</div>

	<div class="hidden w-full grid-cols-[1fr_auto_1fr] items-center gap-3 md:grid">
		<TheLogo />
		<div class="flex items-center justify-center">
			<BigCalendarDateNavigator />
		</div>
		<div class="flex items-center justify-end gap-3">
			<BigCalendarViewSwitcher />
			<ThemeSwitcher />
		</div>
	</div>
</template>
