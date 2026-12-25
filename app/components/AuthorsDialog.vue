<script setup lang="ts">
import { AUTHORS } from "~/constants"
</script>

<template>
	<MiDialog description="Інформація про розробників цього застосунку">
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon name="ph:users" />
				Про авторів
			</span>
		</template>

		<template #trigger>
			<MiButton variant="ghost" size="sm" block class="justify-start">
				<AppIcon name="ph:info" class="shrink-0" />
				Про авторів
			</MiButton>
		</template>

		<div class="space-y-4">
			<MiList as="ul">
				<MiListRow v-for="author in AUTHORS" :key="author.name" as="li">
					<MiAvatar :name="author.name" :src="author.avatar" />
					<span class="mi-list__text">
						<span class="mi-list__title">{{ author.name }}</span>
						<span class="mi-list__sub">{{ author.role }}</span>
					</span>
					<MiTooltip
						><MiTooltipTrigger
							><MiButton
								:href="author.linkedin"
								target="_blank"
								rel="noopener noreferrer"
								variant="ghost"
								icon
								:aria-label="`Профіль ${author.name} в LinkedIn`"
							>
								<AppIcon
									name="brandico:linkedin-rect"
								/> </MiButton></MiTooltipTrigger
						><MiTooltipContent>Профіль у LinkedIn</MiTooltipContent></MiTooltip
					>
				</MiListRow>
			</MiList>

			<div class="text-fg-2 text-center text-base">
				<p>Застосунок розроблено за підтримки</p>
				<p>Харківського національного університету радіоелектроніки</p>
				<p class="mt-2 text-[0.65rem] leading-relaxed">
					Mindenit Schedule не є офіційним джерелом розкладу занять ХНУРЕ. Адміністрація
					сайту не несе відповідальності за актуальність та достовірність інформації щодо
					розкладу. Для отримання офіційної інформації рекомендуємо звертатися до
					офіційних джерел університету.
				</p>
			</div>
		</div>

		<template #footer>
			<div class="text-fg-2 flex w-full items-center justify-center gap-2 text-sm">
				<AppIcon name="ph:heart" class="text-danger" />
				Зроблено з любов'ю
			</div>
		</template>
	</MiDialog>
</template>
