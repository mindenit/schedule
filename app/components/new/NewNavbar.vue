<script setup lang="ts">
const isMenuOpen = ref(false)
// The add dialog lives in app.vue, so the menu would stay open under it.
const isAddOpen = useState(DIALOG_KEYS.scheduleAdd, () => false)
watch(isAddOpen, (open) => {
	if (open) isMenuOpen.value = false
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
			<div class="flex h-full flex-col gap-2">
				<ClientOnly>
					<NewSelect />
				</ClientOnly>
				<NewSidebar class="min-h-0 flex-1" />
			</div>
		</MiSheet>

		<div class="min-w-0 flex-1 overflow-hidden">
			<BigCalendarDateNavigator />
		</div>

		<div class="flex shrink-0 items-center gap-1">
			<FiltersDialog variant="ghost" />
			<BigCalendarViewSwitcher variant="iconOnly" />
			<AccountMenu />
		</div>
	</div>

	<div class="hidden w-full grid-cols-[1fr_auto_1fr] items-center gap-3 md:grid">
		<div class="flex min-w-0 items-center gap-4">
			<!-- The wordmark gives way to the picker where the header is tight. -->
			<TheLogo class="max-lg:hidden" />
			<div class="w-60 min-w-0">
				<ClientOnly>
					<NewSelect />
					<template #fallback>
						<MiSkeleton animation="pulse" class="h-9 w-full" />
					</template>
				</ClientOnly>
			</div>
		</div>
		<div class="flex items-center justify-center">
			<BigCalendarDateNavigator />
		</div>
		<div class="flex items-center justify-end gap-3">
			<FiltersDialog variant="ghost" />
			<BigCalendarViewSwitcher />
			<AccountMenu />
		</div>
	</div>
</template>
