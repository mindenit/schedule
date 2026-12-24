<script setup lang="ts">
const { trackEvent } = useAnalytics()

const tab = ref("schedule")
watch(tab, (value) =>
	trackEvent("settings_tab_changed", { tab: value as "schedule" | "links" | "bug" })
)
</script>

<template>
	<MiTabs v-model="tab" variant="segmented">
		<MiTabsList aria-label="Розділи налаштувань">
			<MiTabsTab value="schedule">Загальні</MiTabsTab>
			<MiTabsTab value="links">Посилання</MiTabsTab>
			<MiTabsTab value="bug">Діагностика</MiTabsTab>
		</MiTabsList>

		<!-- MiTabs keeps every panel mounted; v-if mounts only the open one. -->
		<MiTabsPanel value="schedule" class="pt-4">
			<ScheduleTab v-if="tab === 'schedule'" />
		</MiTabsPanel>
		<MiTabsPanel value="links" class="pt-4">
			<SettingsLinksManagement v-if="tab === 'links'" />
		</MiTabsPanel>
		<MiTabsPanel value="bug" class="pt-4">
			<DiagnosticsTab v-if="tab === 'bug'" />
		</MiTabsPanel>
	</MiTabs>
</template>
