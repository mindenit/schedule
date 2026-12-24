<script setup lang="ts">
import { AUTHORS } from "~/constants"
</script>

<template>
	<MiDialog title="Про авторів" description="Інформація про розробників цього застосунку">
		<template #trigger>
			<MiButton variant="ghost" size="sm" block class="justify-start">
				<AppIcon name="lucide:info" />
				Про авторів
			</MiButton>
		</template>

		<div class="space-y-4">
			<div
				v-for="author in AUTHORS"
				:key="author.name"
				class="bg-muted flex items-center gap-3 rounded-lg p-3"
			>
				<img
					:src="author.avatar"
					:alt="author.name"
					width="40"
					height="40"
					class="pointer-events-none size-10 rounded-full object-cover"
					loading="lazy"
				/>
				<div>
					<p class="font-medium">{{ author.name }}</p>
					<p class="text-muted-foreground text-sm">{{ author.role }}</p>
				</div>
				<MiButton
					:href="author.linkedin"
					target="_blank"
					rel="noopener noreferrer"
					variant="ghost"
					icon
					:aria-label="`Профіль ${author.name} в LinkedIn`"
					class="ml-auto shrink-0"
				>
					<AppIcon name="brandico:linkedin-rect" />
				</MiButton>
			</div>

			<div class="text-muted-foreground text-center text-base">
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
			<div
				class="text-muted-foreground flex w-full items-center justify-center gap-2 text-sm"
			>
				<AppIcon name="lucide:heart" class="text-red-500" />
				Зроблено з любов'ю
			</div>
		</template>
	</MiDialog>
</template>
