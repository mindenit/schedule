<template>
	<MiDialog description="Завантажте наш офіційний додаток для Android">
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon name="logos:android-icon" size="lg" />
				Наш Android додаток
			</span>
		</template>

		<MiList>
			<MiListRow>
				<AppIcon name="logos:android-icon" size="lg" class="shrink-0" />
				<span class="mi-list__text">
					<span class="mi-list__title">Встановіть наш додаток на Android</span>
					<span class="mi-list__sub">Зручний доступ до розкладу з вашого телефону</span>
				</span>
			</MiListRow>
		</MiList>
		<div class="mt-4">
			<PlayMarketButton :switch-on-mobile="false" />
		</div>
	</MiDialog>
</template>
