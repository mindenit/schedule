<script setup lang="ts">
const { trackEvent } = useAnalytics()
const isAuthEnabled = useState<boolean>("auth:enabled")

const tab = ref("schedule")
watch(tab, (value) =>
	trackEvent("settings_tab_changed", { tab: value as "schedule" | "links" | "account" | "bug" })
)
</script>

<template>
	<MiTabs v-model="tab" variant="segmented" block scroll>
		<!-- flex-auto: tabs as wide as their labels on phones, where the row scrolls. -->
		<MiTabsList aria-label="Розділи налаштувань">
			<MiTabsTab value="schedule" class="max-sm:flex-auto">Загальні</MiTabsTab>
			<MiTabsTab value="links" class="max-sm:flex-auto">Посилання</MiTabsTab>
			<MiTabsTab v-if="isAuthEnabled" value="account" class="max-sm:flex-auto">
				Акаунт
			</MiTabsTab>
			<MiTabsTab value="bug" class="max-sm:flex-auto">Діагностика</MiTabsTab>
		</MiTabsList>

		<!-- MiTabs keeps every panel mounted; v-if mounts only the open one. -->
		<MiTabsPanel value="schedule" class="pt-4">
			<ScheduleTab v-if="tab === 'schedule'" />
		</MiTabsPanel>
		<MiTabsPanel value="links" class="pt-4">
			<SettingsLinksManagement v-if="tab === 'links'" />
		</MiTabsPanel>
		<MiTabsPanel v-if="isAuthEnabled" value="account" class="pt-4">
			<AccountTab v-if="tab === 'account'" />
		</MiTabsPanel>
		<MiTabsPanel value="bug" class="pt-4">
			<DiagnosticsTab v-if="tab === 'bug'" />
		</MiTabsPanel>
	</MiTabs>
</template>
