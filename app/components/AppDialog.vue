<template>
	<MiDialog
		title="Наш Android додаток"
		description="Завантажте наш офіційний додаток для Android"
	>
		<div class="flex items-center gap-3">
			<AppIcon name="logos:android-icon" size="lg" class="shrink-0" />
			<div>
				<p class="font-medium">Встановіть наш додаток на Android</p>
				<p class="text-fg-2 text-sm">Зручний доступ до розкладу з вашого телефону</p>
			</div>
		</div>
		<div class="mt-4">
			<PlayMarketButton :switch-on-mobile="false" />
		</div>
	</MiDialog>
</template>
