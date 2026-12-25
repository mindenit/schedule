<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query"
import type { Group, Teacher, Auditorium, Subject } from "@mindenit/nurekit"
import { FILTERS_LESSON_TYPES } from "~/constants/filters"
import { EVENT_TYPE_COLORS } from "~/constants/calendar"
import type { TEventType } from "~/types/calendar"
import {
	groupTeachersOptions,
	groupAuditoriumsOptions,
	groupSubjectsOptions,
} from "~/queries/groups"
import {
	teacherGroupsOptions,
	teacherAuditoriumsOptions,
	teacherSubjectsOptions,
} from "~/queries/teachers"
import {
	auditoriumGroupsOptions,
	auditoriumTeachersOptions,
	auditoriumSubjectsOptions,
} from "~/queries/auditoriums"

const props = defineProps<{ class?: string; variant?: "primary" | "ghost" }>()

const filtersStore = useFiltersStore()
const scheduleStore = useScheduleStore()
const { trackEvent } = useAnalytics()

const isOpen = ref(false)

const selectedSchedule = computed(() => scheduleStore.selectedSchedule)

const { data: teachers } = useQuery<Teacher[]>(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	computed((): any => {
		if (selectedSchedule.value?.type === "group" && selectedSchedule.value?.id) {
			return groupTeachersOptions(selectedSchedule.value.id)
		}
		if (selectedSchedule.value?.type === "auditorium" && selectedSchedule.value?.id) {
			return auditoriumTeachersOptions(selectedSchedule.value.id)
		}
		return {
			queryKey: ["disabled-teachers"],
			queryFn: (): Promise<Teacher[]> => Promise.resolve([]),
			enabled: false,
		}
	})
)

const { data: auditoriums } = useQuery<Auditorium[]>(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	computed((): any =>
		selectedSchedule.value?.type === "group" && selectedSchedule.value?.id
			? groupAuditoriumsOptions(selectedSchedule.value.id)
			: selectedSchedule.value?.type === "teacher" && selectedSchedule.value?.id
				? teacherAuditoriumsOptions(selectedSchedule.value.id)
				: {
						queryKey: ["disabled-auditoriums"],
						queryFn: (): Promise<Auditorium[]> => Promise.resolve([]),
						enabled: false,
					}
	)
)

const { data: subjects } = useQuery<Subject[]>(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	computed((): any => {
		if (selectedSchedule.value?.type === "group" && selectedSchedule.value?.id) {
			return groupSubjectsOptions(selectedSchedule.value.id)
		}
		if (selectedSchedule.value?.type === "teacher" && selectedSchedule.value?.id) {
			return teacherSubjectsOptions(selectedSchedule.value.id)
		}
		if (selectedSchedule.value?.type === "auditorium" && selectedSchedule.value?.id) {
			return auditoriumSubjectsOptions(selectedSchedule.value.id)
		}
		return {
			queryKey: ["disabled-subjects"],
			queryFn: (): Promise<Subject[]> => Promise.resolve([]),
			enabled: false,
		}
	})
)

const { data: groups } = useQuery<Group[]>(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	computed((): any => {
		if (selectedSchedule.value?.type === "teacher" && selectedSchedule.value?.id) {
			return teacherGroupsOptions(selectedSchedule.value.id)
		}
		if (selectedSchedule.value?.type === "auditorium" && selectedSchedule.value?.id) {
			return auditoriumGroupsOptions(selectedSchedule.value.id)
		}
		return {
			queryKey: ["disabled-groups"],
			queryFn: (): Promise<Group[]> => Promise.resolve([]),
			enabled: false,
		}
	})
)

watch(isOpen, (open) => {
	if (open) {
		trackEvent("filters_opened")
		if (selectedSchedule.value) {
			filtersStore.loadFilters(selectedSchedule.value.id, selectedSchedule.value.type)
		}
	}
	if (!open && filtersStore.hasActive) {
		const active = filtersStore.activeFilters
		trackEvent("filters_applied", {
			lesson_types: active.lessonTypes.length,
			teachers: active.teachers.length,
			auditoriums: active.auditoriums.length,
			subjects: active.subjects.length,
			groups_count: active.groups.length,
		})
	}
})

function resetFilters() {
	filtersStore.clearAll()
	trackEvent("filters_reset")
	toast.info("Фільтри скинуто")
}
</script>

<template>
	<div :class="['relative inline-flex shrink-0', props.class]">
		<MiDialog
			v-model:open="isOpen"
			size="md-wide"
			description="Налаштуйте фільтри для відображення розкладу."
		>
			<template #title>
				<span class="flex items-center gap-2">
					<AppIcon name="ph:funnel" />
					Фільтри
				</span>
			</template>

			<template #trigger>
				<MiTooltip
					><MiTooltipTrigger>
						<MiButton :variant="props.variant ?? 'primary'" icon aria-label="Фільтри">
							<AppIcon name="ph:funnel" />
						</MiButton> </MiTooltipTrigger
					><MiTooltipContent>Фільтри</MiTooltipContent></MiTooltip
				>
			</template>

			<MiEmptyState
				v-if="!selectedSchedule"
				heading="Оберіть розклад для налаштування фільтрів"
			/>

			<MiAccordion v-else>
				<MiAccordionItem heading="Типи занять">
					<div class="flex flex-wrap gap-2">
						<MiChip
							v-for="lessonType in FILTERS_LESSON_TYPES"
							:key="lessonType.id"
							:pressed="filtersStore.isActive('lessonTypes', lessonType.id)"
							@click="filtersStore.toggle('lessonTypes', lessonType.id)"
						>
							<span
								aria-hidden="true"
								class="event-mark inline-block size-2.5 rounded-full"
								:class="EVENT_TYPE_COLORS[lessonType.id as TEventType]"
							/>
							{{ lessonType.name }}
						</MiChip>
					</div>
				</MiAccordionItem>

				<MiAccordionItem
					v-if="
						groups &&
						groups.length > 0 &&
						(selectedSchedule.type === 'teacher' ||
							selectedSchedule.type === 'auditorium')
					"
					heading="Групи"
				>
					<div class="flex flex-wrap gap-2">
						<MiChip
							v-for="group in groups"
							:key="group.id"
							:pressed="filtersStore.isActive('groups', group.id)"
							@click="filtersStore.toggle('groups', group.id)"
						>
							{{ group.name }}
						</MiChip>
					</div>
				</MiAccordionItem>

				<MiAccordionItem
					v-if="
						teachers &&
						teachers.length > 0 &&
						(selectedSchedule.type === 'group' ||
							selectedSchedule.type === 'auditorium')
					"
					heading="Викладачі"
				>
					<div class="flex flex-wrap gap-2">
						<MiChip
							v-for="teacher in teachers"
							:key="teacher.id"
							:pressed="filtersStore.isActive('teachers', teacher.id)"
							@click="filtersStore.toggle('teachers', teacher.id)"
						>
							{{ teacher.shortName }}
						</MiChip>
					</div>
				</MiAccordionItem>

				<MiAccordionItem
					v-if="
						auditoriums &&
						auditoriums.length > 0 &&
						(selectedSchedule.type === 'group' || selectedSchedule.type === 'teacher')
					"
					heading="Аудиторії"
				>
					<div class="flex flex-wrap gap-2">
						<MiChip
							v-for="auditorium in auditoriums"
							:key="auditorium.id"
							:pressed="filtersStore.isActive('auditoriums', auditorium.id)"
							@click="filtersStore.toggle('auditoriums', auditorium.id)"
						>
							{{ auditorium.name }}
						</MiChip>
					</div>
				</MiAccordionItem>

				<MiAccordionItem v-if="subjects && subjects.length > 0" heading="Предмети">
					<div class="flex flex-wrap gap-2">
						<MiChip
							v-for="subject in subjects"
							:key="subject.id"
							:pressed="filtersStore.isActive('subjects', subject.id)"
							@click="filtersStore.toggle('subjects', subject.id)"
						>
							{{ subject.brief }}
						</MiChip>
					</div>
				</MiAccordionItem>
			</MiAccordion>

			<template v-if="selectedSchedule" #footer="{ close }">
				<MiButton variant="outline" @click="resetFilters">
					<AppIcon name="ph:arrow-counter-clockwise" />
					Скинути
				</MiButton>
				<MiButton variant="primary" @click="close">
					<AppIcon name="ph:check" />
					Зберегти
				</MiButton>
			</template>
		</MiDialog>

		<Transition
			enter-active-class="transition-[transform,opacity] duration-200 ease-out"
			enter-from-class="scale-0 opacity-0"
			enter-to-class="scale-100 opacity-100"
			leave-active-class="transition-[transform,opacity] duration-150 ease-in"
			leave-from-class="scale-100 opacity-100"
			leave-to-class="scale-0 opacity-0"
		>
			<MiBadge
				v-if="filtersStore.activeCount > 0"
				count
				variant="acc"
				class="ring-win absolute -top-2 -right-2 ring-2"
			>
				{{ filtersStore.activeCount }}
			</MiBadge>
		</Transition>
	</div>
</template>
