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
		title="Поділіться посиланнями"
		description="Створіть посилання для передачі іншим користувачам"
	>
		<div v-if="!sharableUrl" class="space-y-4">
			<p class="text-fg-2 text-sm">
				Буде створено посилання для {{ selectedLinkIds.length }}
				{{ pluralUk(selectedLinkIds.length, "посилання", "посилання", "посилань") }}
			</p>
			<MiButton
				variant="primary"
				block
				:disabled="isLoading || selectedLinkIds.length === 0"
				@click="handleCreateLink"
			>
				<AppIcon name="lucide:share-2" />
				Створити посилання для поділу
			</MiButton>
		</div>

		<div v-else class="space-y-4">
			<div class="bg-fill-1 rounded-r3 space-y-2 p-3">
				<p class="text-fg-2 text-xs">Ваше посилання:</p>
				<div class="flex items-center gap-2">
					<code class="bg-win rounded-r1 flex-1 p-2 text-xs break-all">
						{{ sharableUrl }}
					</code>
					<MiButton
						icon
						variant="outline"
						:class="{ 'bg-ok-soft': copied }"
						:aria-label="copied ? 'Скопійовано' : 'Копіювати посилання'"
						@click="copyToClipboard"
					>
						<AppIcon :name="copied ? 'lucide:check' : 'lucide:copy'" />
					</MiButton>
				</div>
			</div>

			<p class="text-fg-2 text-xs">
				Відправте це посилання тій особі, яка хоче імпортувати ваші посилання
			</p>

			<MiButton variant="outline" block @click="handleClose"> Готово </MiButton>
		</div>
	</MiDialog>
</template>
