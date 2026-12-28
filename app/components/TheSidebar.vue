<script setup lang="ts">
interface Props {
	showAddDialog: boolean
}
defineProps<Props>()

// The dialogs live in app.vue, so switching the layout does not unmount an open one.
const isSettingsOpen = useState(DIALOG_KEYS.settings, () => false)
const isAuthorsOpen = useState(DIALOG_KEYS.authors, () => false)
const { trackEvent } = useAnalytics()

function openSettings() {
	isSettingsOpen.value = true
	trackEvent("settings_opened")
}
</script>

<template>
	<div class="flex h-full flex-col gap-2">
		<div v-if="showAddDialog" class="flex flex-col gap-2">
			<div class="flex items-center gap-2">
				<ScheduleAddDialogTrigger variant="sidebar" />
				<FiltersDialog class="hidden md:flex" />
			</div>
			<div class="flex items-center gap-2">
				<ClientOnly>
					<ScheduleSelect />
					<ScheduleDeleteButton />
					<template #fallback>
						<MiSkeleton animation="pulse" class="h-9 w-full" />
						<MiSkeleton animation="pulse" class="size-9 shrink-0" />
					</template>
				</ClientOnly>
			</div>
		</div>
		<div v-else class="flex flex-col gap-2">
			<div class="flex items-center gap-2">
				<ClientOnly>
					<ScheduleSelect />
					<ScheduleDeleteButton />
					<template #fallback>
						<MiSkeleton animation="pulse" class="h-9 w-full" />
						<MiSkeleton animation="pulse" class="size-9 shrink-0" />
					</template>
				</ClientOnly>
			</div>
		</div>

		<!-- Scrolls as one, so short screens keep the lessons readable and the footer in view. -->
		<!-- overflow-x-hidden: the hit area of a small MiButton reaches past the edge and would add a scrollbar. -->
		<div class="flex min-h-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto">
			<SidebarCalendar />
			<SidebarTodayEvents />
		</div>

		<ClientOnly>
			<ScheduleEphemeralBanner variant="card" />
		</ClientOnly>

		<TelegramButton />
		<div class="flex items-center justify-between gap-1">
			<div class="min-w-0 flex-1">
				<MiButton
					variant="ghost"
					size="sm"
					block
					class="justify-start"
					@click="isAuthorsOpen = true"
				>
					<AppIcon name="ph:info" class="shrink-0" />
					Про авторів
				</MiButton>
			</div>
			<div class="flex shrink-0 items-center gap-1">
				<PlayMarketButton variant="button" class="max-md:hidden" />
				<MiTooltip>
					<MiTooltipTrigger>
						<MiButton
							icon
							variant="ghost"
							aria-label="Налаштування"
							@click="openSettings"
						>
							<AppIcon name="ph:gear" />
						</MiButton>
					</MiTooltipTrigger>
					<MiTooltipContent>Налаштування</MiTooltipContent>
				</MiTooltip>
			</div>
		</div>
		<NuxtLink
			to="/groups"
			:prefetch="false"
			class="text-fg-2 self-center text-xs hover:underline"
		>
			Усі групи
		</NuxtLink>
	</div>
</template>
