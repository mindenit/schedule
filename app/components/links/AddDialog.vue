<script setup lang="ts">
interface Props {
	modelValue?: boolean
	link?: Link | null
}

const props = withDefaults(defineProps<Props>(), {
	modelValue: false,
	link: null,
})

const emit = defineEmits(["update:modelValue", "save"])

const internalLink = ref<Partial<Link>>({ url: "", name: "" })
const urlError = ref("")

const isOpen = computed({
	get: () => props.modelValue,
	set: (value) => emit("update:modelValue", value),
})

watch(isOpen, (open) => {
	if (open) {
		internalLink.value = { ...(props.link || { url: "", name: "" }) }
		urlError.value = ""
	}
})

const save = () => {
	const url = normalizeLinkUrl(internalLink.value.url)
	if (!url) {
		urlError.value = "Введіть адресу сайту, наприклад https://zoom.us/j/123"
		return
	}
	emit("save", { ...internalLink.value, url })
	isOpen.value = false
}
</script>

<template>
	<MiDialog
		v-model:open="isOpen"
		description="Вставте посилання та, за бажанням, вкажіть його назву."
	>
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon :name="link ? 'ph:pencil-simple' : 'ph:link'" />
				{{ link ? "Редагувати" : "Додати" }} посилання
			</span>
		</template>

		<div class="grid gap-4">
			<MiFormField label="URL" :error="urlError">
				<MiTextField
					v-model="internalLink.url"
					placeholder="https://..."
					@update:model-value="urlError = ''"
				/>
			</MiFormField>
			<MiFormField label="Назва" optional="(необов'язково)">
				<MiTextField v-model="internalLink.name" maxlength="255" />
			</MiFormField>
		</div>
		<template #footer>
			<MiButton variant="primary" @click="save">Зберегти</MiButton>
		</template>
	</MiDialog>
</template>
