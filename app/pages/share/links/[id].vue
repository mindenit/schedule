<script setup lang="ts">
import type { SharableLink } from "@mindenit/nurekit"
import { NuxtLink } from "#components"

useSeo({
	title: "Імпорт спільних посилань",
	description: "Вам запропоновано імпортувати колекцію посилань до вашого розкладу.",
	noindex: true,
})

definePageMeta({
	layout: "without-navbar",
})

const route = useRoute()
const { getSharableLink, isLoading } = useSharableLinks()
const linksStore = useLinksStore()
const { trackEvent } = useAnalytics()

const linkId = route.params.id as string
const sharableData = ref<SharableLink | null>(null)
const loadingData = ref(true)
const accepted = ref(false)
const expired = ref(false)
const error = ref<string | null>(null)

onMounted(async () => {
	try {
		const data = await getSharableLink(linkId)
		if (data) {
			sharableData.value = data
		} else {
			expired.value = true
		}
	} catch {
		error.value = "Сталась помилка при завантаженні посилань"
	} finally {
		loadingData.value = false
	}
})

const totalLinks = computed(() => {
	if (!sharableData.value) return 0
	let count = 0
	for (const entry of Object.values(sharableData.value.links)) {
		for (const links of Object.values(entry.events)) {
			count += links?.length ?? 0
		}
	}
	return count
})

const handleImport = () => {
	if (!sharableData.value) return
	linksStore.mergeBlobIntoLinks(sharableData.value.links)
	accepted.value = true
	trackEvent("links_share_accepted", { count: totalLinks.value })
	toast.success("Успішно", { description: "Посилання імпортовано до вашого розпорядження" })
}
</script>

<template>
	<div class="mx-auto w-full max-w-2xl pt-6">
		<MiEmptyState v-if="loadingData" class="min-h-[70dvh]">
			<template #icon><MiSpinner /></template>
			Завантаження посилань...
		</MiEmptyState>

		<MiEmptyState v-else-if="error" class="min-h-[70dvh]" heading="Помилка" :heading-level="2">
			<template #icon>
				<AppIcon name="ph:warning-circle" class="text-danger" size="xl" />
			</template>
			{{ error }}
		</MiEmptyState>

		<MiEmptyState
			v-else-if="expired"
			class="min-h-[70dvh]"
			heading="Посилання недоступне"
			:heading-level="2"
		>
			<template #icon><AppIcon name="ph:link-break" size="xl" /></template>
			Термін дії цього посилання закінчився або воно не існує.
			<template #actions>
				<MiButton :as="NuxtLink" to="/" variant="outline" size="sm">
					<AppIcon name="ph:arrow-left" />
					На головну
				</MiButton>
			</template>
		</MiEmptyState>

		<MiEmptyState
			v-else-if="accepted"
			class="min-h-[70dvh]"
			heading="Імпорт завершено"
			:heading-level="2"
		>
			<template #icon><AppIcon name="ph:check-circle" class="text-ok" size="xl" /></template>
			{{ totalLinks }}
			{{ pluralUk(totalLinks, "посилання", "посилання", "посилань") }} додано до вашого
			розпорядження
			<template #actions>
				<MiButton :as="NuxtLink" to="/" variant="primary" size="sm">
					<AppIcon name="ph:arrow-left" />
					На головну
				</MiButton>
			</template>
		</MiEmptyState>

		<!-- Preview -->
		<div v-else-if="sharableData" class="space-y-5">
			<div>
				<h1 class="text-xl font-semibold">Імпорт посилань</h1>
				<p class="text-fg-2 mt-0.5 text-sm">
					{{ totalLinks }}
					{{ pluralUk(totalLinks, "посилання", "посилання", "посилань") }} від іншого
					користувача
				</p>
			</div>

			<MiSection
				v-for="(subjectData, subjectKey) in sharableData.links"
				:key="subjectKey"
				:heading="subjectData.subject.title"
				:description="subjectData.subject.brief"
			>
				<MiList>
					<template
						v-for="(eventLinks, eventType) in subjectData.events"
						:key="eventType"
					>
						<MiListRow v-for="link in eventLinks" :key="link.id">
							<MiBadge>{{ eventType }}</MiBadge>
							<span class="mi-list__text">
								<span class="mi-list__title truncate">{{ link.name }}</span>
								<span class="mi-list__sub truncate">{{ link.url }}</span>
							</span>
							<MiTooltip>
								<MiTooltipTrigger>
									<MiButton
										:href="link.url"
										target="_blank"
										rel="noopener noreferrer"
										variant="ghost"
										size="sm"
										icon
										:aria-label="`Відкрити ${link.name}`"
									>
										<AppIcon name="ph:arrow-square-out" />
									</MiButton>
								</MiTooltipTrigger>
								<MiTooltipContent>Відкрити посилання</MiTooltipContent>
							</MiTooltip>
						</MiListRow>
					</template>
				</MiList>
			</MiSection>

			<div class="flex gap-2">
				<MiButton variant="primary" :disabled="isLoading" @click="handleImport">
					<AppIcon name="ph:download-simple" />
					Імпортувати
				</MiButton>
				<MiButton :as="NuxtLink" to="/" variant="ghost">Скасувати</MiButton>
			</div>
		</div>
	</div>
</template>
