<script setup lang="ts">
const colorMode = useColorMode()
const { trackEvent } = useAnalytics()

const isSettingsOpen = useState(DIALOG_KEYS.settings, () => false)
const isAuthorsOpen = useState(DIALOG_KEYS.authors, () => false)
const isAccountOpen = useState(DIALOG_KEYS.account, () => false)
const isAuthEnabled = useState<boolean>("auth:enabled")
const { loggedIn, user } = useUserSession()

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

function openAccount() {
	if (!loggedIn.value) return window.location.assign("/auth/mindenit")
	isAccountOpen.value = true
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
				<MiAvatar v-if="loggedIn" :name="user?.name" size="sm" />
				<AppIcon v-else name="ph:user" />
			</MiButton>
		</MiMenuTrigger>
		<MiMenuContent align="end">
			<template v-if="isAuthEnabled">
				<MiMenuItem @select="openAccount">
					<template #leading>
						<MiAvatar
							v-if="loggedIn"
							:name="user?.name"
							class="size-4 text-[10px] leading-4"
						/>
						<AppIcon v-else name="ph:sign-in" />
					</template>
					{{ loggedIn ? user?.name || "Ваш акаунт" : "Увійти" }}
				</MiMenuItem>
				<MiMenuSeparator />
			</template>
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
		</MiMenuContent>
	</MiMenu>
</template>
