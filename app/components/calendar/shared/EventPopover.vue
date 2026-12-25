<script setup lang="ts">
import type { Schedule, Subject } from "@mindenit/nurekit"
import { useLinksStore, type Link } from "~/stores/links"

interface Props {
	event: Schedule
}

const props = defineProps<Props>()

const { formatTimeRange, formatDate, getEventTypeColor, getEventTypeLabel } = useEventFormatting()
const linksStore = useLinksStore()
const { saveLink: saveLinkCrud, deleteLink: deleteLinkCrud } = useLinkCrud()
const { trackEvent } = useAnalytics()

const eventLinks = computed(() => linksStore.getLinks(props.event.subject.id, props.event.type))

const eventTypeLabel = computed(() => getEventTypeLabel(props.event.type))
const eventTypeColor = computed(() => getEventTypeColor(props.event.type))
const formattedTimeRange = computed(() => formatTimeRange(props.event))
const formattedDate = computed(() => formatDate(props.event.startedAt))

const pairIndexText = computed(() => {
	return `Пара ${props.event.pairIndex} з ${props.event.pairsCount}`
})

const teachersText = computed(() => {
	if (!props.event.teachers || props.event.teachers.length === 0) return "Не вказані"
	return props.event.teachers.map((teacher) => teacher.shortName).join(", ")
})

const groupsText = computed(() => {
	if (!props.event.groups || props.event.groups.length === 0) return "Не вказані"
	return props.event.groups.map((group) => group.name).join(", ")
})

const auditoriumText = computed(() => {
	return props.event.auditorium?.name || "Не вказана"
})

const pairNumber = computed(() => {
	return `${props.event.numberPair} пара`
})

const showLinkDialog = ref(false)
const editingLink = ref<Link | null>(null)

const addLink = () => {
	editingLink.value = null
	showLinkDialog.value = true
}

const editLink = (link: Link) => {
	editingLink.value = link
	showLinkDialog.value = true
}

const saveLink = (linkData: Partial<Link>) => {
	const subjectInfo: Subject = {
		id: props.event.subject.id,
		title: props.event.subject.title,
		brief: props.event.subject.brief,
	}
	saveLinkCrud(props.event.subject.id, props.event.type, linkData, subjectInfo, editingLink.value)
}

const deleteLink = (linkId: string) => {
	deleteLinkCrud(props.event.subject.id, props.event.type, linkId)
}
</script>

<template>
	<div class="space-y-3">
		<div class="flex items-start gap-2.5">
			<div
				class="event-mark shadow-el1 mt-1 h-3 w-3 shrink-0 rounded-full dark:shadow-none"
				:class="eventTypeColor"
			/>
			<div class="min-w-0 flex-1">
				<h3 class="text-sm leading-tight font-semibold tracking-tight">
					{{ event.subject.title }}
				</h3>
				<div class="mt-1 flex items-center gap-1.5">
					<span class="text-fg-2 text-xs font-medium">{{ event.subject.brief }}</span>
					<span class="text-fg-2">·</span>
					<span class="text-fg-2 text-xs">{{ eventTypeLabel }}</span>
				</div>
			</div>
		</div>

		<div class="bg-fill-1 rounded-r3 space-y-1.5 p-2.5 text-xs">
			<div class="flex items-center gap-2">
				<AppIcon name="ph:clock" size="3.5" class="text-fg-2 shrink-0" />
				<span class="font-medium">{{ formattedTimeRange }}</span>
				<span class="text-fg-2">·</span>
				<span class="text-fg-2">{{ pairNumber }}</span>
			</div>

			<div class="flex items-center gap-2">
				<AppIcon name="ph:calendar-blank" size="3.5" class="text-fg-2 shrink-0" />
				<span>{{ formattedDate }}</span>
				<span class="text-fg-2">·</span>
				<span class="text-fg-2">{{ pairIndexText }}</span>
			</div>
		</div>

		<div class="space-y-2 text-xs">
			<div class="grid grid-cols-2 gap-3">
				<div class="flex items-start gap-2">
					<AppIcon name="ph:map-pin" size="3.5" class="text-fg-2 mt-0.5 shrink-0" />
					<div class="min-w-0 flex-1">
						<div class="truncate font-medium">{{ auditoriumText }}</div>
						<div class="text-fg-2 text-[0.688rem]">Аудиторія</div>
					</div>
				</div>

				<div class="flex items-start gap-2">
					<AppIcon name="ph:user" size="3.5" class="text-fg-2 mt-0.5 shrink-0" />
					<div class="min-w-0 flex-1">
						<div class="truncate">{{ teachersText }}</div>
						<div class="text-fg-2 text-[0.688rem]">
							{{ event.teachers.length === 1 ? "Викладач" : "Викладачі" }}
						</div>
					</div>
				</div>
			</div>

			<div class="flex items-start gap-2">
				<AppIcon name="ph:users" size="3.5" class="text-fg-2 mt-0.5 shrink-0" />
				<div class="flex-1">
					<div>{{ groupsText }}</div>
					<div class="text-fg-2 text-[0.688rem]">
						{{ event.groups.length === 1 ? "Група" : "Групи" }}
					</div>
				</div>
			</div>
		</div>

		<!-- Links Section -->
		<div class="border-t pt-3">
			<div class="mb-2 flex items-center justify-between">
				<h4 class="flex items-center gap-1.5 text-xs font-semibold">
					<AppIcon name="ph:link" size="3.5" />
					Посилання
				</h4>
				<MiTooltip
					><MiTooltipTrigger
						><MiButton
							icon
							size="sm"
							variant="ghost"
							aria-label="Додати посилання"
							@click="addLink"
						>
							<AppIcon name="ph:plus" size="3.5" /> </MiButton></MiTooltipTrigger
					><MiTooltipContent>Додати посилання</MiTooltipContent></MiTooltip
				>
			</div>
			<div v-if="eventLinks.length" class="max-h-35 space-y-1 overflow-auto">
				<div
					v-for="link in eventLinks"
					:key="link.id"
					class="bg-fill-1 hover:bg-fill-2 group rounded-r2 flex items-center
						justify-between gap-2 px-2 py-1.5 transition-colors"
				>
					<a
						:href="link.url"
						target="_blank"
						class="text-acc-text truncate text-xs font-medium hover:underline"
						@click="trackEvent('link_opened')"
					>
						{{ link.name }}
					</a>
					<div class="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
						<MiTooltip>
							<MiTooltipTrigger>
								<MiButton
									icon
									size="sm"
									variant="ghost"
									aria-label="Редагувати посилання"
									@click="editLink(link)"
								>
									<AppIcon name="ph:pencil-simple" size="xs" />
								</MiButton>
							</MiTooltipTrigger>
							<MiTooltipContent>Редагувати посилання</MiTooltipContent>
						</MiTooltip>
						<MiTooltip>
							<MiTooltipTrigger>
								<MiButton
									icon
									size="sm"
									variant="ghost"
									class="text-danger"
									aria-label="Видалити посилання"
									@click="deleteLink(link.id)"
								>
									<AppIcon name="ph:trash" size="xs" />
								</MiButton>
							</MiTooltipTrigger>
							<MiTooltipContent>Видалити посилання</MiTooltipContent>
						</MiTooltip>
					</div>
				</div>
			</div>
			<MiEmptyState v-else>Немає збережених посилань</MiEmptyState>
		</div>

		<LinksAddDialog v-model="showLinkDialog" :link="editingLink" @save="saveLink" />
	</div>
</template>
