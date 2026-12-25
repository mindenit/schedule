<script setup lang="ts">
const colorMode = useColorMode()
const { trackEvent } = useAnalytics()

const handleClick = () => {
	const next = colorMode.value === "light" ? "dark" : "light"
	colorMode.preference = next
	trackEvent("theme_changed", { theme: next })
}

const themeIcon = computed(() => (colorMode.value !== "light" ? "ph:moon" : "ph:sun"))
const label = computed(() =>
	colorMode.value === "light" ? "Увімкнути темну тему" : "Увімкнути світлу тему"
)
</script>

<template>
	<MiTooltip>
		<MiTooltipTrigger>
			<MiButton variant="ghost" icon :aria-label="label" @click="handleClick()">
				<AppIcon :name="themeIcon" />
			</MiButton>
		</MiTooltipTrigger>
		<MiTooltipContent>{{ label }}</MiTooltipContent>
	</MiTooltip>
</template>
