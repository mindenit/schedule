<script setup lang="ts">
import { defineAsyncComponent } from "vue"

/**
 * SnowEffect is a ~500 LOC seasonal canvas component, on by itself only in the holiday season.
 * Loading it lazily keeps it out of the initial JS bundle so users who never
 * toggle the setting pay nothing for it. Wrapped in <ClientOnly> already, so
 * SSR doesn't try to resolve the dynamic import.
 */
const SnowEffect = defineAsyncComponent(() => import("~/components/backgrounds/SnowEffect.vue"))

const { isSnowEnabled, snow, isShortcutsOpen } = useAppShell()
const isAuthEnabled = useState<boolean>("auth:enabled")
</script>

<template>
	<NuxtRouteAnnouncer />
	<NuxtLayout>
		<NuxtPage />
	</NuxtLayout>
	<ClientOnly>
		<SnowEffect v-if="isSnowEnabled" v-bind="snow" />
		<SyncQuestionDialog />
	</ClientOnly>
	<MiToaster :visible-toasts="5" :duration="3000" close-button />
	<AppShortcutsDialog v-model:open="isShortcutsOpen" />
	<ScheduleAddDialog />
	<SettingsDialog />
	<AccountDialog v-if="isAuthEnabled" />
	<AuthorsDialog />
</template>
