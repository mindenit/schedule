<template>
	<div
		class="bg-muted/50 flex w-full items-center gap-0.5 px-1 py-2 md:hidden [&_button]:size-8
			[&_button_svg]:size-3.5"
	>
		<MiSheet side="left" title="Меню">
			<template #trigger>
				<MiButton variant="ghost" icon class="shrink-0" aria-label="Відкрити меню">
					<AppIcon name="lucide:menu" />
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

	<div class="hidden w-full grid-cols-3 items-center md:grid">
		<TheLogo />
		<div class="flex items-center justify-center">
			<BigCalendarDateNavigator />
		</div>
		<div class="flex items-center justify-end gap-3">
			<PlayMarketButton variant="button" />
			<BigCalendarViewSwitcher />
			<ThemeSwitcher />
		</div>
	</div>
</template>
