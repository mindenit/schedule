<script setup lang="ts">
const syncStore = useSyncStore()
const { question, isQuestionOpen } = storeToRefs(syncStore)

function answer(choice: "add" | "replace") {
	isQuestionOpen.value = false
	syncStore.sync(choice)
}
</script>

<template>
	<MiDialog
		v-if="question === 'account'"
		v-model:open="isQuestionOpen"
		size="md-wide"
		title="Дані іншого акаунта"
		description="На цьому пристрої є посилання й розклади з іншого акаунта. Поки ви не оберете, що з ними робити, синхронізація не працює."
	>
		<ul class="text-fg-2 list-disc space-y-1 pl-5 text-sm">
			<li>Додати: дані пристрою об'єднаються з даними вашого акаунта.</li>
			<li>Замінити: дані пристрою зникнуть, залишаться лише дані вашого акаунта.</li>
		</ul>
		<template #footer>
			<MiButton @click="isQuestionOpen = false">Не зараз</MiButton>
			<MiButton variant="danger" @click="answer('replace')">Замінити</MiButton>
			<MiButton variant="primary" @click="answer('add')">Додати до акаунта</MiButton>
		</template>
	</MiDialog>
	<MiDialog
		v-else-if="question === 'erased'"
		v-model:open="isQuestionOpen"
		title="Синхронізовані дані видалено"
		description="Дані вашого акаунта стерто. На цьому пристрої вони збереглися. Завантажити їх в акаунт знову?"
	>
		<template #footer>
			<MiButton @click="isQuestionOpen = false">Не зараз</MiButton>
			<MiButton variant="primary" @click="answer('add')">Завантажити знову</MiButton>
		</template>
	</MiDialog>
</template>
