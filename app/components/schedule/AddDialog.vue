<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query"
import { useInfiniteScroll } from "@vueuse/core"
import { groupsOptions } from "~/queries/groups"
import { teachersOptions } from "~/queries/teachers"
import { auditoriumsOptions } from "~/queries/auditoriums"
import type { Group, Teacher, Auditorium } from "@mindenit/nurekit"
import { ITEMS_PER_PAGE, getScheduleIcon } from "~/constants/schedule"
import type { ScheduleTabType, GenericScheduleItem } from "~/types/schedule"

const scheduleStore = useScheduleStore()
const { trackEvent } = useAnalytics()

const searchQuery = ref("")
const activeTab = ref<ScheduleTabType>("group")

// useState makes the open state globally accessible — e.g. Root.vue's
// "no schedule" CTA can open this dialog without prop drilling.
const isDialogOpen = useState(DIALOG_KEYS.scheduleAdd, () => false)

const {
	data: groups,
	isLoading: isGroupsLoading,
	isError: isGroupsError,
	error: groupsError,
	refetch: refetchGroups,
} = useQuery<Group[]>(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	computed((): any => ({ ...groupsOptions(), enabled: isDialogOpen.value }))
)
const {
	data: teachers,
	isLoading: isTeachersLoading,
	isError: isTeachersError,
	error: teachersError,
	refetch: refetchTeachers,
} = useQuery<Teacher[]>(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	computed((): any => ({ ...teachersOptions(), enabled: isDialogOpen.value }))
)
const {
	data: auditoriums,
	isLoading: isAuditoriumsLoading,
	isError: isAuditoriumsError,
	error: auditoriumsError,
	refetch: refetchAuditoriums,
} = useQuery<Auditorium[]>(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	computed((): any => ({ ...auditoriumsOptions(), enabled: isDialogOpen.value }))
)

interface TabConfig<T> {
	data: Ref<T[] | undefined>
	isLoading: Ref<boolean>
	isError: Ref<boolean>
	error: Ref<Error | null>
	refetch: () => unknown
	emptyMessage: string
	searchEmptyMessage: string
	mapper: (item: T) => GenericScheduleItem
}

const tabConfig = {
	group: {
		data: groups,
		isLoading: isGroupsLoading,
		isError: isGroupsError,
		error: groupsError,
		refetch: refetchGroups,
		emptyMessage: "Групи не знайдено",
		searchEmptyMessage: "Нічого не знайдено за запитом",
		mapper: (item: Group): GenericScheduleItem => ({
			id: item.id,
			name: item.name,
			type: "group",
		}),
	} satisfies TabConfig<Group>,
	teacher: {
		data: teachers,
		isLoading: isTeachersLoading,
		isError: isTeachersError,
		error: teachersError,
		refetch: refetchTeachers,
		emptyMessage: "Викладачів не знайдено",
		searchEmptyMessage: "Нічого не знайдено за запитом",
		mapper: (item: Teacher): GenericScheduleItem => ({
			id: item.id,
			name: item.shortName,
			type: "teacher",
		}),
	} satisfies TabConfig<Teacher>,
	auditorium: {
		data: auditoriums,
		isLoading: isAuditoriumsLoading,
		isError: isAuditoriumsError,
		error: auditoriumsError,
		refetch: refetchAuditoriums,
		emptyMessage: "Аудиторій не знайдено",
		searchEmptyMessage: "Нічого не знайдено за запитом",
		mapper: (item: Auditorium): GenericScheduleItem => ({
			id: item.id,
			name: item.name,
			type: "auditorium",
		}),
	} satisfies TabConfig<Auditorium>,
} as const

const displayCounts = reactive({
	group: ITEMS_PER_PAGE,
	teacher: ITEMS_PER_PAGE,
	auditorium: ITEMS_PER_PAGE,
})

const scrollRefs = {
	group: ref<HTMLElement>(),
	teacher: ref<HTMLElement>(),
	auditorium: ref<HTMLElement>(),
}

const getFilteredItems = (tabType: ScheduleTabType): GenericScheduleItem[] => {
	const config = tabConfig[tabType]
	const rawData = config.data.value

	if (!rawData) return []

	const mappedData = (rawData as unknown[]).map(
		config.mapper as (item: unknown) => GenericScheduleItem
	)

	if (!searchQuery.value.trim()) return mappedData

	return mappedData.filter((item) =>
		item.name.toLowerCase().includes(searchQuery.value.toLowerCase())
	)
}

const getDisplayedItems = (tabType: ScheduleTabType): GenericScheduleItem[] => {
	const filtered = getFilteredItems(tabType)
	const count = displayCounts[tabType] ?? ITEMS_PER_PAGE
	return filtered.slice(0, count)
}

const resetFunctions: Record<ScheduleTabType, () => void> = {} as Record<
	ScheduleTabType,
	() => void
>

Object.keys(tabConfig).forEach((tabType) => {
	const tab = tabType as ScheduleTabType

	const { reset } = useInfiniteScroll(
		scrollRefs[tab],
		() => {
			const filtered = getFilteredItems(tab)
			const current = displayCounts[tab] ?? 0
			if (current < filtered.length) {
				displayCounts[tab] = current + ITEMS_PER_PAGE
			}
		},
		{
			distance: 50,
			canLoadMore: () => {
				const filtered = getFilteredItems(tab)
				const current = displayCounts[tab] ?? 0
				return current < filtered.length
			},
		}
	)

	resetFunctions[tab] = reset
})

// Debounced: fires schedule_search_used once the user pauses typing (300ms).
// Only tracks non-empty queries to avoid noise on clear/reset.
const debouncedSearchTracked = useDebounceFn((query: string) => {
	if (!query.trim()) return
	const hasResults = getFilteredItems(activeTab.value).length > 0
	trackEvent("schedule_search_used", { has_results: hasResults })
}, 300)

watch(searchQuery, (q) => {
	Object.keys(displayCounts).forEach((tab) => {
		const key = tab as ScheduleTabType
		displayCounts[key] = ITEMS_PER_PAGE
		resetFunctions[key]?.()
	})
	debouncedSearchTracked(q)
})

const handleTabChange = (newTab: string | undefined) => {
	activeTab.value = newTab as ScheduleTabType
	searchQuery.value = ""
	Object.keys(displayCounts).forEach((tab) => {
		const key = tab as ScheduleTabType
		displayCounts[key] = ITEMS_PER_PAGE
		resetFunctions[key]?.()
	})
	trackEvent("add_dialog_tab_changed", {
		tab: activeTab.value as "group" | "teacher" | "auditorium",
	})
}

const handleCardClick = (item: GenericScheduleItem) => {
	const alreadyExists = scheduleStore.allSchedules.some(
		(s) => String(s.id) === String(item.id) && s.type === item.type
	)
	scheduleStore.addSchedule(item)
	trackEvent("schedule_added", { type: item.type })
	if (alreadyExists) {
		toast.info("Розклад вже збережено", {
			description: `«${item.name}» вже є у вашому списку — переключено на нього`,
		})
	} else {
		toast.success("Розклад додано", {
			description: `«${item.name}» збережено`,
		})
	}
	isDialogOpen.value = false
}
</script>

<template>
	<MiDialog
		v-model:open="isDialogOpen"
		size="md-wide"
		description="Оберіть групу, викладача або аудиторію"
	>
		<template #title>
			<span class="flex items-center gap-2">
				<AppIcon name="ph:calendar-plus" />
				Оберіть розклад
			</span>
		</template>

		<MiTabs
			variant="segmented"
			block
			:model-value="activeTab"
			@update:model-value="handleTabChange"
		>
			<MiTabsList aria-label="Тип розкладу">
				<MiTabsTab value="group">Групи</MiTabsTab>
				<MiTabsTab value="teacher">Викладачі</MiTabsTab>
				<MiTabsTab value="auditorium">Аудиторії</MiTabsTab>
			</MiTabsList>

			<!-- MiTabs keeps every panel mounted; v-if renders only the open list. -->
			<MiTabsPanel
				v-for="(config, tabType) in tabConfig"
				:key="tabType"
				:value="tabType"
				class="pt-4"
			>
				<template v-if="activeTab === tabType">
					<div v-if="config.isLoading.value" class="flex justify-center p-4">
						<MiSpinner />
					</div>
					<MiAlert
						v-else-if="config.isError.value"
						tone="danger"
						heading="Сталася помилка"
					>
						{{ describeError(config.error.value) }}
						<template #actions>
							<MiButton size="sm" @click="config.refetch()"
								>Спробувати знову</MiButton
							>
						</template>
					</MiAlert>
					<template v-else-if="config.data.value && config.data.value.length > 0">
						<MiSearchField
							v-model="searchQuery"
							fill
							class="mb-2"
							placeholder="Пошук..."
							aria-label="Пошук розкладу"
						/>
						<div
							:ref="
								(el: Element | ComponentPublicInstance | null) => {
									scrollRefs[tabType].value = el as HTMLElement | undefined
								}
							"
							class="h-100 overflow-y-auto"
							tabindex="0"
							role="region"
							:aria-label="`Список ${tabType === 'group' ? 'груп' : tabType === 'teacher' ? 'викладачів' : 'аудиторій'}`"
						>
							<template v-if="getDisplayedItems(tabType).length > 0">
								<MiList>
									<MiListRow
										v-for="item in getDisplayedItems(tabType)"
										:key="item.id"
										as="button"
										@click="handleCardClick(item)"
									>
										<span
											class="mi-list__icon mi-list__icon--acc"
											aria-hidden="true"
										>
											<AppIcon :name="getScheduleIcon(tabType)" />
										</span>
										<span class="mi-list__text">
											<span class="mi-list__title">{{ item.name }}</span>
										</span>
									</MiListRow>
								</MiList>

								<div
									v-if="displayCounts[tabType] < getFilteredItems(tabType).length"
									class="flex justify-center p-4"
								>
									<div class="text-fg-2 text-sm">
										Показано {{ getDisplayedItems(tabType).length }} з
										{{ getFilteredItems(tabType).length }}
									</div>
								</div>
							</template>
							<MiEmptyState
								v-else
								:heading="
									searchQuery ? config.searchEmptyMessage : config.emptyMessage
								"
							/>
						</div>
					</template>
					<MiEmptyState v-else :heading="config.emptyMessage" />
				</template>
			</MiTabsPanel>
		</MiTabs>
	</MiDialog>
</template>
