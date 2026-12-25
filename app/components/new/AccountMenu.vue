<script setup lang="ts">
// The account button: signed-in state (avatar) will replace the icon here.
const colorMode = useColorMode()
const { trackEvent } = useAnalytics()

const isSettingsOpen = useState(DIALOG_KEYS.settings, () => false)
const isAuthorsOpen = useState(DIALOG_KEYS.authors, () => false)

const isDark = computed({
	get: () => colorMode.value === "dark",
	set: (dark: boolean) => {
		const theme = dark ? "dark" : "light"
		colorMode.preference = theme
		trackEvent("theme_changed", { theme })
	},
})

function openSettings() {
	isSettingsOpen.value = true
	trackEvent("settings_opened")
}

function openExternal(url: string, event: "telegram_clicked" | "play_market_clicked") {
	trackEvent(event)
	window.open(url, "_blank", "noopener,noreferrer")
}
</script>

<template>
	<MiMenu>
		<MiMenuTrigger>
			<MiButton
				variant="outline"
				icon
				class="shrink-0 rounded-full"
				aria-label="Акаунт і меню"
			>
				<AppIcon name="ph:user" />
			</MiButton>
		</MiMenuTrigger>
		<MiMenuContent align="end">
			<!-- Teaser. A disabled row gets no pointer or focus, so the note is written on it. -->
			<MiMenuItem disabled>
				<template #leading><AppIcon name="ph:user" /></template>
				Профіль
				<template #description>Вже в активній розробці</template>
				<template #tail><MiBadge variant="soft" size="sm">Скоро</MiBadge></template>
			</MiMenuItem>
			<MiMenuSeparator />
			<MiMenuCheckboxItem v-model:checked="isDark">
				<template #leading><AppIcon name="ph:moon" /></template>
				Темна тема
			</MiMenuCheckboxItem>
			<MiMenuItem @select="openSettings">
				<template #leading><AppIcon name="ph:gear" /></template>
				Налаштування
			</MiMenuItem>
			<MiMenuItem @select="isAuthorsOpen = true">
				<template #leading><AppIcon name="ph:info" /></template>
				Про авторів
			</MiMenuItem>
			<MiMenuSeparator />
			<MiMenuItem @select="openExternal(TELEGRAM_URL, 'telegram_clicked')">
				<template #leading><AppIcon name="mingcute:telegram-fill" /></template>
				Telegram
			</MiMenuItem>
			<MiMenuItem @select="openExternal(PLAY_STORE_URL, 'play_market_clicked')">
				<template #leading><AppIcon name="mingcute:google-play-fill" /></template>
				Google Play
			</MiMenuItem>
		</MiMenuContent>
	</MiMenu>
</template>
