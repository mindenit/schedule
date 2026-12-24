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

const isOpen = computed({
	get: () => props.modelValue,
	set: (value) => emit("update:modelValue", value),
})

watch(isOpen, (open) => {
	if (open) {
		internalLink.value = { ...(props.link || { url: "", name: "" }) }
	}
})

const save = () => {
	emit("save", internalLink.value)
	isOpen.value = false
}
</script>

<template>
	<UiDialog v-model:open="isOpen">
		<UiDialogContent>
			<UiDialogHeader>
				<UiDialogTitle class="flex items-center gap-2">
					<AppIcon :name="link ? 'lucide:pencil' : 'lucide:link'" />
					{{ link ? "Редагувати" : "Додати" }} посилання
				</UiDialogTitle>
				<UiDialogDescription>
					Вставте посилання та, за бажанням, вкажіть його назву.
				</UiDialogDescription>
			</UiDialogHeader>
			<div class="grid gap-4">
				<MiFormField label="URL">
					<MiTextField v-model="internalLink.url" placeholder="https://..." />
				</MiFormField>
				<MiFormField label="Назва" optional="(необов'язково)">
					<MiTextField v-model="internalLink.name" />
				</MiFormField>
			</div>
			<UiDialogFooter>
				<MiButton variant="primary" type="submit" @click="save">Зберегти</MiButton>
			</UiDialogFooter>
		</UiDialogContent>
	</UiDialog>
</template>
