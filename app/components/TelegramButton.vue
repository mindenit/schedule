<script setup lang="ts">
const { trackEvent } = useAnalytics()
</script>

<template>
	<MiButton
		href="https://t.me/mindenit"
		target="_blank"
		rel="noopener noreferrer"
		variant="tonal"
		@click="trackEvent('telegram_clicked')"
	>
		<AppIcon name="mingcute:telegram-fill" />
		Приєднатися до Telegram
	</MiButton>
</template>
