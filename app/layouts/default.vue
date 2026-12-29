<script setup lang="ts">
const { isNewLayout } = storeToRefs(useSettingsStore())

// Who uses which design. Switching it is a `settings_changed` event.
const { trackEvent } = useAnalytics()
onMounted(() => trackEvent("design_used", { design: isNewLayout.value ? "new" : "classic" }))
</script>

<template>
	<div>
		<DialogManager />

		<!-- One tree for every width, so the navbar and the page mount only once. -->
		<div class="relative flex h-dvh flex-col overflow-hidden">
			<div class="shrink-0">
				<HiringInfo />
				<AppOfflineBanner />
				<div class="md:hidden">
					<ClientOnly>
						<ScheduleEphemeralBanner />
					</ClientOnly>
				</div>
			</div>

			<div class="flex min-h-0 flex-1 flex-col md:p-6">
				<nav aria-label="Головна навігація">
					<NewNavbar v-if="isNewLayout" />
					<TheNavbar v-else />
				</nav>
				<div
					class="flex min-h-0 flex-1 flex-col md:mt-6 md:grid md:grid-cols-[280px_1fr]
						md:gap-6"
				>
					<aside class="hidden min-h-0 flex-col gap-4 md:flex">
						<!-- Phones never see it, so they skip hydrating it. -->
						<LazyNewSidebar
							v-if="isNewLayout"
							hydrate-on-media-query="(min-width: 768px)"
						/>
						<LazyTheSidebar
							v-else
							show-add-dialog
							hydrate-on-media-query="(min-width: 768px)"
						/>
					</aside>
					<main class="flex min-h-0 flex-1 flex-col">
						<h1 class="sr-only">{{ SEO_DEFAULT_TITLE }}</h1>
						<slot />
					</main>
				</div>
			</div>

			<template v-if="!isNewLayout">
				<div class="fixed right-8 bottom-10 z-50 md:hidden">
					<ScheduleAddDialogTrigger variant="fab" />
				</div>
				<div class="fixed bottom-10 left-8 z-50 md:hidden">
					<PlayMarketButton />
				</div>
			</template>
		</div>
	</div>
</template>
