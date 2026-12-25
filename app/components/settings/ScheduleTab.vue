<script setup lang="ts">
import { storeToRefs } from "pinia"
import { useSettingsStore } from "~/stores/settings"
import { CURATED_TIMEZONES, TIMEZONE_LOCAL, getUtcOffsetLabel } from "~/constants/timezones"

const scheduleStore = useScheduleStore()
const settingsStore = useSettingsStore()
const { trackEvent } = useAnalytics()
const {
	isNewLayout,
	snowMode,
	snowIntensity,
	snowWind,
	isSnowPiling,
	isSnowEnabled,
	isUrlSyncEnabled,
	timezone,
} = storeToRefs(settingsStore)

// Analytics opt-out, shown only when analytics is configured.
const isAnalyticsConfigured = !!useRuntimeConfig().public.rybbitSiteId
const analyticsConsent = useLocalStorage<string>(STORAGE_KEYS.analyticsConsent, "accepted")
const isAnalyticsEnabled = computed({
	get: () => analyticsConsent.value !== "declined",
	set: (value: boolean) => (analyticsConsent.value = value ? "accepted" : "declined"),
})
const { effectiveTimezone } = useTimezone()
const { selectedSchedule } = storeToRefs(scheduleStore)
const { exportAcademicYearSchedule, isLoading } = useScheduleIcsExport()

// Shared state — useState keys keep one ref across all call-sites.
const isShortcutsOpen = useState(DIALOG_KEYS.shortcuts, () => false)
const isSettingsOpen = useState(DIALOG_KEYS.settings, () => false)

async function openShortcuts() {
	// Close settings first; wait a tick so Reka tears down its overlay before
	// the shortcuts dialog mounts — prevents z-index stacking and Escape conflicts.
	isSettingsOpen.value = false
	await nextTick()
	isShortcutsOpen.value = true
}

const handleIcsExportAcademicYear = async () => {
	if (!selectedSchedule.value) {
		toast.warning("Оберіть розклад", {
			description: "Спочатку оберіть групу, викладача або аудиторію",
		})
		return
	}

	const schedule = selectedSchedule.value
	await exportAcademicYearSchedule(schedule.id, schedule.type, {
		customFilename: `academic-schedule-${schedule.name}-${new Date().getFullYear()}.ics`,
	})
	trackEvent("ics_exported", { schedule_type: schedule.type })
}
</script>

<template>
	<div class="space-y-6">
		<MiSection heading="Експорт розкладу" :level="3" :landmark="false">
			<MiList>
				<MiListRow>
					<span class="mi-list__text">
						<span class="mi-list__title">Навчальний рік</span>
						<span class="mi-list__sub">
							Завантажте розклад у форматі .ics для Google Календар, Apple Calendar
							тощо
						</span>
					</span>
					<MiButton
						variant="primary"
						size="sm"
						:loading="isLoading"
						@click="handleIcsExportAcademicYear"
					>
						<AppIcon name="ph:download-simple" />
						Експорт
					</MiButton>
				</MiListRow>
			</MiList>
		</MiSection>

		<MiSection heading="Поведінка" :level="3" :landmark="false">
			<MiList>
				<MiListRow as="label">
					<span class="mi-list__text">
						<span class="mi-list__title">Синхронізація з URL</span>
						<span class="mi-list__sub">
							Зберігати вигляд, дату та розклад у адресному рядку для обміну
							посиланнями
						</span>
					</span>
					<MiSwitch
						v-model="isUrlSyncEnabled"
						aria-label="Синхронізація з URL"
						@update:model-value="
							trackEvent('settings_changed', { setting: 'url_sync', value: $event })
						"
					/>
				</MiListRow>

				<MiListRow v-if="isAnalyticsConfigured" as="label">
					<span class="mi-list__text">
						<span class="mi-list__title">Аналітика використання</span>
						<span class="mi-list__sub">
							Анонімна статистика без файлів cookie. Зміна діє після перезавантаження
							сторінки
						</span>
					</span>
					<MiSwitch
						v-model="isAnalyticsEnabled"
						aria-label="Аналітика використання"
						@update:model-value="
							trackEvent('settings_changed', { setting: 'analytics', value: $event })
						"
					/>
				</MiListRow>

				<MiListRow wrap>
					<span class="mi-list__text">
						<span class="mi-list__title">Часовий пояс</span>
						<span class="mi-list__sub">
							Відображення часу подій та експорт .ics у вибраному часовому поясі
						</span>
					</span>
					<MiDropdown
						v-model="timezone"
						class="mi-list__full"
						aria-label="Часовий пояс"
						placeholder="Оберіть часовий пояс..."
						@update:model-value="
							trackEvent('settings_changed', {
								setting: 'timezone',
								value: $event as string,
							})
						"
					>
						<MiDropdownItem :value="TIMEZONE_LOCAL">Локальний (браузер)</MiDropdownItem>
						<MiDropdownGroup
							v-for="group in CURATED_TIMEZONES"
							:key="group.group"
							:label="group.group"
						>
							<MiDropdownItem
								v-for="zone in group.zones"
								:key="zone.iana"
								:value="zone.iana"
							>
								{{ zone.label }}
								<template #tail>{{ getUtcOffsetLabel(zone.iana) }}</template>
							</MiDropdownItem>
						</MiDropdownGroup>
					</MiDropdown>
					<span v-if="timezone !== TIMEZONE_LOCAL" class="mi-list__sub mi-list__full">
						Активний: {{ effectiveTimezone }}
					</span>
				</MiListRow>
			</MiList>
		</MiSection>

		<MiSection heading="Зовнішній вигляд" :level="3" :landmark="false">
			<MiList>
				<MiListRow as="label">
					<span class="mi-list__text">
						<span class="mi-list__title">Новий дизайн</span>
						<span class="mi-list__sub">
							Оновлений інтерфейс, який ми тестуємо. Можна вимкнути будь-коли
						</span>
					</span>
					<MiSwitch
						v-model="isNewLayout"
						aria-label="Новий дизайн"
						@update:model-value="
							trackEvent('settings_changed', { setting: 'new_layout', value: $event })
						"
					/>
				</MiListRow>

				<MiListRow wrap>
					<span class="mi-list__text">
						<span class="mi-list__title">Снігопад</span>
						<span class="mi-list__sub">Автоматично йде з 25 грудня по 7 січня</span>
					</span>
					<MiDropdown
						v-model="snowMode"
						class="mi-list__full"
						aria-label="Снігопад"
						@update:model-value="
							trackEvent('settings_changed', {
								setting: 'snow',
								value: $event as string,
							})
						"
					>
						<MiDropdownItem value="auto">Автоматично</MiDropdownItem>
						<MiDropdownItem value="on">Увімкнено</MiDropdownItem>
						<MiDropdownItem value="off">Вимкнено</MiDropdownItem>
					</MiDropdown>
				</MiListRow>

				<MiListRow v-if="isSnowEnabled" wrap>
					<span class="mi-list__text">
						<span class="mi-list__title">Інтенсивність снігу</span>
					</span>
					<MiDropdown
						v-model="snowIntensity"
						class="mi-list__full"
						aria-label="Інтенсивність снігу"
						@update:model-value="
							trackEvent('settings_changed', {
								setting: 'snow_intensity',
								value: $event as string,
							})
						"
					>
						<MiDropdownItem value="light">Слабкий</MiDropdownItem>
						<MiDropdownItem value="medium">Помірний</MiDropdownItem>
						<MiDropdownItem value="heavy">Сильний</MiDropdownItem>
					</MiDropdown>
				</MiListRow>

				<MiListRow v-if="isSnowEnabled" wrap>
					<span class="mi-list__text">
						<span class="mi-list__title">Вітер</span>
					</span>
					<MiDropdown
						v-model="snowWind"
						class="mi-list__full"
						aria-label="Вітер"
						@update:model-value="
							trackEvent('settings_changed', {
								setting: 'snow_wind',
								value: $event as string,
							})
						"
					>
						<MiDropdownItem value="left">Ліворуч</MiDropdownItem>
						<MiDropdownItem value="none">Без вітру</MiDropdownItem>
						<MiDropdownItem value="right">Праворуч</MiDropdownItem>
					</MiDropdown>
				</MiListRow>

				<MiListRow v-if="isSnowEnabled" as="label">
					<span class="mi-list__text">
						<span class="mi-list__title">Замети</span>
						<span class="mi-list__sub">Сніг накопичується внизу екрана</span>
					</span>
					<MiSwitch
						v-model="isSnowPiling"
						aria-label="Замети"
						@update:model-value="
							trackEvent('settings_changed', { setting: 'snow_piles', value: $event })
						"
					/>
				</MiListRow>
			</MiList>
		</MiSection>

		<MiSection heading="Довідка" :level="3" :landmark="false">
			<MiList>
				<MiListRow>
					<span class="mi-list__text">
						<span class="mi-list__title">Гарячі клавіші</span>
						<span class="mi-list__sub">Швидка навігація по календарю без миші</span>
					</span>
					<MiButton size="sm" variant="outline" @click="openShortcuts">
						<AppIcon name="ph:keyboard" />
						Переглянути
					</MiButton>
				</MiListRow>
			</MiList>
		</MiSection>
	</div>
</template>
