<script setup lang="ts">
import type { Schedule } from "@mindenit/nurekit"
import type { TEventType } from "~/types/calendar"
import { EVENT_TYPE_COLORS, EVENT_TYPE_LABELS } from "~/constants/calendar"

// With `note` the item is a one-line row: subject on the left, the note on the right.
// `events` holds the parallel copies of one class, usually just one.
const props = defineProps<{ events: Schedule[]; note?: string }>()
const event = computed(() => props.events[0]!)
const count = computed(() => props.events.length)
const suffix = computed(() => (count.value > 1 ? ` ×${count.value}` : ""))

const { formatTime } = useEventFormatting()
const { trackEvent } = useAnalytics()

const card = computed(() => ({
	startTime: formatTime(event.value.startedAt),
	endTime: formatTime(event.value.endedAt),
	auditorium: event.value.auditorium?.name ?? "Не вказана",
	type: event.value.type as TEventType,
	name: event.value.subject.title + suffix.value,
}))
</script>

<template>
	<!-- Same split as EventBlock: a sheet on small screens, a popover from lg. -->
	<div class="lg:hidden">
		<MiSheet side="bottom" title="Деталі заняття">
			<template #trigger>
				<button
					type="button"
					class="rounded-r2 block w-full cursor-pointer text-left"
					:aria-label="
						note
							? `${event.subject.title}, ${EVENT_TYPE_LABELS[card.type]}, ${note}`
							: undefined
					"
					@click="trackEvent('event_opened', { lesson_type: event.type })"
				>
					<span
						v-if="note"
						class="hover:bg-fill-1 rounded-r2 flex items-center gap-2 px-2 py-1.5"
					>
						<span
							class="event-mark size-2.5 shrink-0 rounded-full"
							:class="EVENT_TYPE_COLORS[card.type]"
						/>
						<span class="min-w-0 flex-1 truncate text-sm font-medium"
							>{{ event.subject.brief }}{{ suffix }}</span
						>
						<span class="text-fg-2 shrink-0 text-xs tabular-nums">{{ note }}</span>
					</span>
					<SidebarEvent v-else v-bind="card" />
				</button>
			</template>
			<BigCalendarMoreEventsPopover
				v-if="count > 1"
				:events="events"
				:date="event.startedAt"
			/>
			<BigCalendarEventPopover v-else :event />
		</MiSheet>
	</div>
	<div class="hidden lg:block">
		<MiPopover>
			<MiPopoverTrigger>
				<button
					type="button"
					class="rounded-r2 block w-full cursor-pointer text-left"
					:aria-label="
						note
							? `${event.subject.title}, ${EVENT_TYPE_LABELS[card.type]}, ${note}`
							: undefined
					"
					@click="trackEvent('event_opened', { lesson_type: event.type })"
				>
					<span
						v-if="note"
						class="hover:bg-fill-1 rounded-r2 flex items-center gap-2 px-2 py-1.5"
					>
						<span
							class="event-mark size-2.5 shrink-0 rounded-full"
							:class="EVENT_TYPE_COLORS[card.type]"
						/>
						<span class="min-w-0 flex-1 truncate text-sm font-medium"
							>{{ event.subject.brief }}{{ suffix }}</span
						>
						<span class="text-fg-2 shrink-0 text-xs tabular-nums">{{ note }}</span>
					</span>
					<SidebarEvent v-else v-bind="card" />
				</button>
			</MiPopoverTrigger>
			<MiPopoverContent align="start" class="w-80 p-4">
				<BigCalendarMoreEventsPopover
					v-if="count > 1"
					:events="events"
					:date="event.startedAt"
				/>
				<BigCalendarEventPopover v-else :event />
			</MiPopoverContent>
		</MiPopover>
	</div>
</template>
