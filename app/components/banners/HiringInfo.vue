<template>
	<div
		v-if="SHOW_HIRING_BANNER"
		class="bg-acc text-acc-fg flex h-12 w-full items-center justify-center px-4"
	>
		<div class="flex items-center justify-center gap-4">
			<div class="flex items-center gap-3">
				<div class="bg-acc-hover flex h-6 w-6 items-center justify-center rounded-full">
					<AppIcon name="lucide:briefcase" size="xs" />
				</div>

				<span class="text-sm font-medium"> Шукаємо людей в команду </span>
			</div>

			<MiButton
				href="https://mindenit.org/hiring"
				target="_blank"
				rel="noopener noreferrer"
				size="sm"
			>
				Долучитися
				<AppIcon name="lucide:arrow-right" size="xs" />
			</MiButton>
		</div>
	</div>
</template>
