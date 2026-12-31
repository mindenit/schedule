<script setup lang="ts">
import type { Schedule } from "@mindenit/nurekit"
import { storeToRefs } from "pinia"

interface Props {
	events: Schedule[]
	hasActiveSchedule: boolean
	isLoading: boolean
	isOfflineNoData: boolean
	error: Error | null
	hasData: boolean
	scheduleName?: string
}

const props = defineProps<Props>()
const emit = defineEmits<{ retry: [] }>()
const calendarStore = useCalendarStore()
const { view } = storeToRefs(calendarStore)
const { trackEvent } = useAnalytics()
const isAddDialogOpen = useState(DIALOG_KEYS.scheduleAdd, () => false)

// SSR renders the calendar with no localStorage access, so hasActiveSchedule is
// always false on the server. This causes a hydration mismatch on blur-sm and the
// overlay content. Fix: treat every render as "loading" until onMounted fires —
// SSR, client hydration, and the first client frame all agree on the same state
// (blurred grid + spinner). After mount the real prop values take over.
const isHydrating = ref(true)
onMounted(() => {
	isHydrating.value = false
})

// Aria-live announcement for screen readers: announces schedule load result.
// Debounced so rapid filter toggles (which cycle isLoading) don't spam.
const announcement = ref("")
let _announceTimer: ReturnType<typeof setTimeout> | null = null

watch(
	[() => props.isLoading, () => props.error, () => props.events.length],
	([loading, err, count], [wasLoading]) => {
		if (isHydrating.value) return
		// Only announce when a loading cycle completes (wasLoading → not loading).
		if (!wasLoading) return
		if (loading) return

		if (_announceTimer) clearTimeout(_announceTimer)
		_announceTimer = setTimeout(() => {
			if (err) {
				announcement.value = "Не вдалося оновити розклад"
			} else if (props.hasActiveSchedule) {
				announcement.value = `Розклад оновлено, ${count} ${pluralUk(count, "подія", "події", "подій")}`
			}
		}, 500)
	}
)

// A failed refresh keeps the saved lessons on screen.
const loadError = computed(() => (props.hasData ? null : props.error))

watch(
	() => props.hasData && !!props.error,
	(isStale) => {
		if (isStale) {
			toast.error("Не вдалося оновити розклад", { description: "Показано збережені дані." })
		}
	}
)

const showOverlay = computed(() => {
	if (isHydrating.value) return true
	return !props.hasActiveSchedule || props.isLoading || props.isOfflineNoData || !!loadError.value
})

const overlayContent = computed(() => {
	if (isHydrating.value) return "loading"
	if (!props.hasActiveSchedule) return "no-schedule"
	if (props.isLoading) return "loading"
	// Offline and TanStack query never resolved (no cached data in IDB).
	if (props.isOfflineNoData) return "offline-no-data"
	if (loadError.value) return "error"
	return null
})

const { isNewLayout } = storeToRefs(useSettingsStore())
</script>

<template>
	<!-- Aria-live region: announces schedule load results to screen readers. -->
	<!-- sr-only keeps it invisible; role=status + aria-live=polite avoids interrupting speech. -->
	<div role="status" aria-live="polite" aria-atomic="true" class="sr-only">
		{{ announcement }}
	</div>

	<div class="hide-scrollbar md:rounded-r3 relative flex h-full flex-col overflow-x-hidden">
		<div
			class="min-h-0 flex-1 transition-[opacity,filter] duration-300 ease-in-out"
			:class="{ 'blur-sm': showOverlay }"
		>
			<NuxtErrorBoundary
				@error="
					(err) => {
						console.error('[Calendar] render error:', err)
						trackEvent('app_error', { status: 0, source: 'calendar' })
						toast.error('Помилка відображення', {
							description: 'Не вдалося відрендерити календар',
						})
					}
				"
			>
				<BigCalendarYearView v-if="view === 'year'" :events="props.events" class="h-full" />
				<BigCalendarMonthView
					v-else-if="view === 'month'"
					:events="props.events"
					class="h-full overflow-y-hidden"
				/>
				<BigCalendarWeekView
					v-else-if="view === 'week'"
					:events="props.events"
					class="h-full"
				/>
				<BigCalendarDayView
					v-else-if="view === 'day'"
					:events="props.events"
					class="h-full"
				/>

				<template #error="{ clearError }">
					<div class="flex h-full items-center justify-center p-4">
						<MiAlert
							tone="danger"
							heading="Помилка відображення календаря"
							class="mx-2 w-sm"
						>
							Виникла непередбачена помилка при рендерингу календаря.
							<template #actions>
								<MiButton size="sm" @click="clearError">Спробувати знову</MiButton>
							</template>
						</MiAlert>
					</div>
				</template>
			</NuxtErrorBoundary>
		</div>

		<Transition
			enter-active-class="transition-opacity duration-300 ease-out"
			enter-from-class="opacity-0"
			enter-to-class="opacity-100"
			leave-active-class="transition-opacity duration-200 ease-in"
			leave-from-class="opacity-100"
			leave-to-class="opacity-0"
		>
			<div
				v-if="showOverlay"
				class="bg-win/70 pointer-events-none absolute inset-0 flex items-center
					justify-center backdrop-blur-sm"
			>
				<MiCard
					v-if="overlayContent === 'no-schedule'"
					flush
					class="shadow-el2 pointer-events-auto mx-4"
				>
					<MiEmptyState heading="Розклад не обрано" :heading-level="2">
						<template #icon><AppIcon name="ph:warning-circle" size="xl" /></template>
						Оберіть або додайте розклад
						<template #actions>
							<MiButton
								variant="primary"
								size="sm"
								:class="{ 'max-md:hidden': !isNewLayout }"
								@click="isAddDialogOpen = true"
							>
								<AppIcon name="ph:plus" />
								Додати розклад
							</MiButton>
							<MiButton
								v-if="isNewLayout"
								:href="PLAY_STORE_URL"
								target="_blank"
								rel="noopener noreferrer"
								variant="ghost"
								size="sm"
								@click="trackEvent('play_market_clicked')"
							>
								<AppIcon name="mingcute:google-play-fill" />
								Android-додаток
							</MiButton>
						</template>
					</MiEmptyState>
				</MiCard>

				<MiSpinner
					v-else-if="overlayContent === 'loading'"
					size="lg"
					label="Завантаження розкладу"
				/>

				<MiCard
					v-else-if="overlayContent === 'offline-no-data'"
					flush
					class="shadow-el2 pointer-events-auto mx-4"
				>
					<MiEmptyState heading="Немає з'єднання" :heading-level="2">
						<template #icon><AppIcon name="ph:wifi-slash" size="xl" /></template>
						Збережених даних для цього розкладу немає
					</MiEmptyState>
				</MiCard>

				<MiAlert
					v-else-if="overlayContent === 'error'"
					tone="danger"
					heading="Помилка"
					class="pointer-events-auto mx-2 w-sm"
				>
					{{ describeError(loadError) }}
					<template #actions>
						<MiButton size="sm" @click="emit('retry')">Спробувати знову</MiButton>
					</template>
				</MiAlert>
			</div>
		</Transition>
	</div>
</template>
