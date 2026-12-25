<script setup lang="ts">
import { storeToRefs } from "pinia"
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from "date-fns"
import { uk } from "date-fns/locale"
import { getScheduleIcon } from "~/constants/schedule"

const scheduleStore = useScheduleStore()
const calendarStore = useCalendarStore()
const { trackEvent } = useAnalytics()
const runtimeConfig = useRuntimeConfig()

const { selectedSchedule, allSchedules } = storeToRefs(scheduleStore)
const { selectedDate, view } = storeToRefs(calendarStore)

const TYPE_LABELS: Record<string, string> = {
	group: "Група",
	teacher: "Викладач",
	auditorium: "Аудиторія",
}

const VIEW_LABELS: Record<string, string> = {
	day: "День",
	week: "Тиждень",
	month: "Місяць",
}

const typeLabel = (type: string) => TYPE_LABELS[type] ?? type
const isActive = (schedule: GenericScheduleItem) =>
	String(selectedSchedule.value?.id) === String(schedule.id) &&
	selectedSchedule.value?.type === schedule.type
const viewLabel = computed(() => VIEW_LABELS[view.value] ?? view.value)

const viewRange = computed(() => {
	const date = selectedDate.value
	if (view.value === "day") {
		const start = new Date(date)
		start.setHours(0, 0, 0, 0)
		const end = new Date(date)
		end.setHours(23, 59, 59, 999)
		return { start, end }
	}
	if (view.value === "week") {
		return {
			start: startOfWeek(date, WEEK_OPTIONS),
			end: endOfWeek(date, WEEK_OPTIONS),
		}
	}
	// month (and year fallback)
	return {
		start: startOfWeek(startOfMonth(date), WEEK_OPTIONS),
		end: endOfWeek(endOfMonth(date), WEEK_OPTIONS),
	}
})

const fmt = (date: Date) => format(date, "dd.MM.yyyy HH:mm:ss", { locale: uk })
const fmtDate = (date: Date) => format(date, "dd.MM.yyyy", { locale: uk })
const toUnix = (date: Date) => Math.floor(date.getTime() / 1000)

const copyAllSchedulesToClipboard = async () => {
	if (allSchedules.value.length === 0) {
		toast.warning("Немає даних для копіювання", {
			description: "Додайте розклади перед копіюванням",
		})
		return
	}

	const now = new Date()
	const active = selectedSchedule.value
	const range = viewRange.value

	const schedulesText = allSchedules.value
		.map((schedule) => {
			const marker = isActive(schedule) ? " [active]" : ""
			const bullet = isActive(schedule) ? "[*]" : "[ ]"
			return `${bullet} ${typeLabel(schedule.type)} • ID: ${schedule.id} • ${schedule.name}${marker}`
		})
		.join("\n")

	const lines = [
		"# Налагодження розкладу",
		"",
		`Версія: v${runtimeConfig.public.appVersion} · ${runtimeConfig.public.commitSha}`,
		`Дата формування: ${fmt(now)}`,
		`Активний вигляд: ${viewLabel.value}`,
		`Обрана дата: ${fmtDate(selectedDate.value)}`,
		active
			? `Обраний розклад: ${active.name} (${typeLabel(active.type)}, ID: ${active.id})`
			: "Обраний розклад: —",
		"",
		"## Збережені розклади",
		"",
		schedulesText,
		"",
		`## Часові мітки поточного вигляду (${viewLabel.value})`,
		"",
		`Початок: ${fmt(range.start)} (Unix: ${toUnix(range.start)})`,
		`Кінець:  ${fmt(range.end)} (Unix: ${toUnix(range.end)})`,
	]

	try {
		const text = lines.join("\n")
		if (navigator.clipboard) {
			await navigator.clipboard.writeText(text)
		} else {
			// Fallback for non-secure contexts (HTTP over LAN, etc.)
			const textarea = document.createElement("textarea")
			textarea.value = text
			textarea.style.position = "fixed"
			textarea.style.opacity = "0"
			document.body.appendChild(textarea)
			textarea.focus()
			textarea.select()
			const ok = document.execCommand("copy")
			document.body.removeChild(textarea)
			if (!ok) throw new Error("execCommand copy failed")
		}
		trackEvent("diagnostics_copied")
		toast.success("Інформацію скопійовано", {
			description: "Дані про розклад та часові мітки скопійовано у буфер обміну",
		})
	} catch {
		toast.error("Помилка копіювання", {
			description: "Не вдалося скопіювати дані у буфер обміну",
		})
	}
}
</script>

<template>
	<div class="space-y-4 pb-4">
		<MiCard>
			<MiFacts>
				<dt>Версія</dt>
				<dd class="mi-facts__num">
					v{{ $config.public.appVersion }} · {{ $config.public.commitSha }}
				</dd>
				<dt>Вигляд</dt>
				<dd>{{ viewLabel }}</dd>
			</MiFacts>
		</MiCard>

		<MiSection heading="Збережені розклади" :level="3" :landmark="false">
			<MiEmptyState v-if="allSchedules.length === 0" heading="Немає збережених розкладів" />
			<MiList v-else as="ul">
				<MiListRow
					v-for="schedule in allSchedules"
					:key="`${schedule.type}-${schedule.id}`"
					as="li"
					:aria-current="isActive(schedule) || undefined"
				>
					<span class="mi-list__icon" aria-hidden="true">
						<AppIcon :name="getScheduleIcon(schedule.type)" />
					</span>
					<span class="mi-list__text">
						<span class="mi-list__title">{{ schedule.name }}</span>
						<span class="mi-list__sub font-mono">
							{{ schedule.type }} • {{ schedule.id }}
						</span>
					</span>
					<MiBadge v-if="isActive(schedule)" variant="acc" size="sm">active</MiBadge>
				</MiListRow>
			</MiList>
		</MiSection>

		<MiSection :heading="`Часові мітки — ${viewLabel}`" :level="3" :landmark="false">
			<MiCard>
				<MiFacts>
					<dt>Початок</dt>
					<dd class="mi-facts__num">
						{{ fmt(viewRange.start) }}
						<span class="text-fg-2">({{ toUnix(viewRange.start) }})</span>
					</dd>
					<dt>Кінець</dt>
					<dd class="mi-facts__num">
						{{ fmt(viewRange.end) }}
						<span class="text-fg-2">({{ toUnix(viewRange.end) }})</span>
					</dd>
				</MiFacts>
			</MiCard>
		</MiSection>

		<MiButton
			variant="outline"
			block
			:disabled="allSchedules.length === 0"
			@click="copyAllSchedulesToClipboard"
		>
			<AppIcon name="ph:copy" />
			Скопіювати для звіту
		</MiButton>
	</div>
</template>
