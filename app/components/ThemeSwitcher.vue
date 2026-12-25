<script setup lang="ts">
const colorMode = useColorMode()
const { trackEvent } = useAnalytics()

const handleClick = () => {
	const next = colorMode.value === "light" ? "dark" : "light"
	colorMode.preference = next
	trackEvent("theme_changed", { theme: next })
}

// The server does not know the theme, so the first client render has to match its guess.
const isMounted = useMounted()
const isLight = computed(() => isMounted.value && colorMode.value === "light")
const themeIcon = computed(() => (isLight.value ? "ph:sun" : "ph:moon"))
const label = computed(() => (isLight.value ? "Увімкнути темну тему" : "Увімкнути світлу тему"))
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
