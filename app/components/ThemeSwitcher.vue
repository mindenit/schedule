<script setup lang="ts">
const colorMode = useColorMode()
const { trackEvent } = useAnalytics()

const handleClick = () => {
	const next = colorMode.value === "light" ? "dark" : "light"
	colorMode.preference = next
	trackEvent("theme_changed", { theme: next })
}

const themeIcon = computed(() => (colorMode.value !== "light" ? "lucide:moon" : "lucide:sun"))
</script>

<template>
	<MiButton
		variant="ghost"
		icon
		:aria-label="colorMode.value === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему'"
		@click="handleClick()"
	>
		<AppIcon :name="themeIcon" />
	</MiButton>
</template>
