<script setup lang="ts">
import { computed, ref } from "vue"
import { useSharableLinks } from "~/composables/useSharableLinks"

interface Props {
	modelValue: boolean
	selectedLinkIds: string[]
}

interface Emits {
	"update:modelValue": [value: boolean]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const isOpen = computed({
	get: () => props.modelValue,
	set: (value) => emit("update:modelValue", value),
})

const { createSharableLink, isLoading } = useSharableLinks()
const { trackEvent } = useAnalytics()
const sharableUrl = ref<string | null>(null)
const copied = ref(false)

const handleCreateLink = async () => {
	const url = await createSharableLink(props.selectedLinkIds)
	if (url) {
		sharableUrl.value = url
		trackEvent("links_shared", { count: props.selectedLinkIds.length })
	}
}

const copyToClipboard = async () => {
	if (!sharableUrl.value) return
	try {
		await navigator.clipboard.writeText(sharableUrl.value)
		copied.value = true
		trackEvent("links_share_url_copied")
		setTimeout(() => {
			copied.value = false
		}, 2000)
	} catch {
		toast.error("Помилка", {
			description: "Не вдалося скопіювати посилання у буфер обміну",
		})
	}
}

const handleClose = () => {
	sharableUrl.value = null
	isOpen.value = false
}
</script>

<template>
	<MiDialog
		v-model:open="isOpen"
		description="Створіть посилання для передачі іншим користувачам"
	>
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon name="ph:share-network" />
				Поділіться посиланнями
			</span>
		</template>

		<div v-if="!sharableUrl" class="space-y-4">
			<p class="text-fg-2 text-sm">
				Буде створено посилання для {{ selectedLinkIds.length }}
				{{ pluralUk(selectedLinkIds.length, "посилання", "посилання", "посилань") }}
			</p>
			<MiButton
				variant="primary"
				block
				:loading="isLoading"
				:disabled="selectedLinkIds.length === 0"
				@click="handleCreateLink"
			>
				<AppIcon name="ph:share-network" />
				Створити посилання для поділу
			</MiButton>
		</div>

		<div v-else class="space-y-4">
			<MiFormField
				label="Ваше посилання"
				hint="Відправте це посилання тій особі, яка хоче імпортувати ваші посилання"
			>
				<div class="flex items-center gap-2">
					<MiTextField :model-value="sharableUrl" readonly class="flex-1" />
					<MiTooltip>
						<MiTooltipTrigger>
							<MiButton
								icon
								variant="outline"
								:class="{ 'bg-ok-soft': copied }"
								:aria-label="copied ? 'Скопійовано' : 'Копіювати посилання'"
								@click="copyToClipboard"
							>
								<AppIcon :name="copied ? 'ph:check' : 'ph:copy'" />
							</MiButton>
						</MiTooltipTrigger>
						<MiTooltipContent>
							{{ copied ? "Скопійовано" : "Копіювати посилання" }}
						</MiTooltipContent>
					</MiTooltip>
				</div>
			</MiFormField>

			<MiButton variant="outline" block @click="handleClose"> Готово </MiButton>
		</div>
	</MiDialog>
</template>
