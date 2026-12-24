<script setup lang="ts">
const { currentDialog, isDialogOpen, closeDialog, initializeDialogs } = useDialogManager()

onMounted(() => {
	initializeDialogs()
})
</script>

<template>
	<AppDialog
		v-if="currentDialog?.component === 'AppDialog'"
		:open="isDialogOpen"
		@update:open="
			(val: boolean) => {
				if (!val) closeDialog()
			}
		"
	/>
</template>
