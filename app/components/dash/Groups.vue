<script setup lang="ts">
import { useQuery, useQueryClient } from "@tanstack/vue-query"
import type { SyncRun, SyncRunGroup } from "~/queries/dash"
import { dashRunGroupsOptions, refetchGroup } from "~/queries/dash"
import { fmt, fmtShort, deltaLabel, deltaClass, groupLabel } from "~/composables/useDash"

const props = defineProps<{
	runs: SyncRun[]
	runsPending: boolean
}>()

// Selected run — default to the latest (first in the list, already sorted desc)
const selectedRunId = ref<number | null>(null)
watch(
	() => props.runs,
	(list) => {
		if (selectedRunId.value === null && list[0]) selectedRunId.value = list[0].id
	},
	{ immediate: true }
)
const effectiveRunId = computed(() => selectedRunId.value)

const { data: groups, isPending: groupsPending } = useQuery(dashRunGroupsOptions(effectiveRunId))

// Search
const search = ref("")
const filteredGroups = computed(() => {
	const list = groups.value ?? []
	const q = search.value.toLowerCase()
	if (!q) return list
	return list.filter(
		(g) => (g.groupName ?? "").toLowerCase().includes(q) || String(g.groupId).includes(q)
	)
})

// Status filter
const statusFilter = ref<"all" | "success" | "failed">("all")
const visibleGroups = computed(() => {
	if (statusFilter.value === "all") return filteredGroups.value
	return filteredGroups.value.filter((g) => g.status === statusFilter.value)
})

const failedCount = computed(() => (groups.value ?? []).filter((g) => g.status === "failed").length)

// Manual refetch — any group, regardless of status
const queryClient = useQueryClient()
const busyIds = ref(new Set<number>())

async function handleRefetch(g: SyncRunGroup) {
	busyIds.value.add(g.groupId)
	try {
		const result = await refetchGroup(g.groupId)
		if (result?.ok) {
			toast.success("Перезапит виконано", {
				description: `${groupLabel(g)} — ${result.eventsCount} подій`,
			})
		} else {
			toast.error("Перезапит не вдався", { description: result?.error ?? groupLabel(g) })
		}
	} catch {
		toast.error("Перезапит не вдався", { description: groupLabel(g) })
	} finally {
		busyIds.value.delete(g.groupId)
		await queryClient.invalidateQueries({ queryKey: ["dash"] })
	}
}
</script>

<template>
	<div>
		<!-- Toolbar -->
		<div class="flex flex-wrap items-center gap-2 border-b px-4 py-3">
			<!-- Run selector -->
			<div class="flex w-full items-center gap-2 sm:w-auto">
				<p class="text-fg-2 shrink-0 text-xs font-medium">Прогін:</p>
				<template v-if="runsPending">
					<MiSkeleton animation="pulse" class="h-8 flex-1 sm:w-48" />
				</template>
				<MiDropdown
					v-else
					v-model="selectedRunId"
					size="sm"
					placeholder="Оберіть прогін"
					aria-label="Прогін"
					class="flex-1 sm:w-56 sm:flex-none"
				>
					<MiDropdownItem v-for="run in runs" :key="run.id" :value="run.id">
						{{ fmt(run.startedAt) }} ({{ run.status === "success" ? "✓" : "✗" }})
					</MiDropdownItem>
				</MiDropdown>
			</div>

			<!-- Status filter + search on same row -->
			<div class="flex w-full items-center gap-2 sm:w-auto">
				<!-- Status filter -->
				<MiDropdown
					v-model="statusFilter"
					size="sm"
					aria-label="Статус групи"
					class="w-32 shrink-0"
				>
					<MiDropdownItem value="all">Всі</MiDropdownItem>
					<MiDropdownItem value="success">Успіх</MiDropdownItem>
					<MiDropdownItem value="failed">
						Помилки
						<template v-if="failedCount" #tail>{{ failedCount }}</template>
					</MiDropdownItem>
				</MiDropdown>

				<!-- Search -->
				<MiSearchField
					v-model="search"
					placeholder="Пошук групи…"
					aria-label="Пошук групи"
					class="min-w-0 flex-1 sm:w-44 sm:flex-none"
				/>

				<!-- Count -->
				<p class="text-fg-2 ml-auto shrink-0 text-xs">
					{{ visibleGroups.length }} / {{ groups?.length ?? "…" }}
				</p>
			</div>
		</div>

		<!-- Loading skeletons -->
		<template v-if="groupsPending">
			<div class="divide-y">
				<div v-for="i in 10" :key="i" class="flex items-center gap-3 px-4 py-2.5">
					<MiSkeleton variant="circle" animation="pulse" class="size-3.5" />
					<MiSkeleton animation="pulse" class="h-3 w-28" />
					<MiSkeleton animation="pulse" class="ml-auto h-3 w-16" />
				</div>
			</div>
		</template>

		<MiEmptyState v-else-if="!visibleGroups.length" heading="Немає груп">
			<template #icon><AppIcon name="ph:users" size="xl" /></template>
			Жодної групи не відповідає фільтру.
		</MiEmptyState>

		<MiTableWrap v-else label="Групи прогону" class="[--mi-table-min-inline-size:21rem]">
			<MiTable aria-label="Групи прогону" class="max-sm:text-xs max-sm:[&_:is(th,td)]:px-2">
				<thead>
					<tr>
						<th>Група</th>
						<th class="mi-table__end w-19 sm:w-28">Подій</th>
						<th class="mi-table__end w-25 sm:w-32">Оновлено</th>
						<th class="w-11 sm:w-14"><span class="sr-only">Дії</span></th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="g in visibleGroups" :key="g.groupId">
						<td class="mi-table__name" :title="g.error ?? undefined">
							<AppIcon
								:name="
									g.status === 'success'
										? 'ph:check-circle-fill'
										: 'ph:x-circle-fill'
								"
								size="3.5"
								class="mr-2 align-[-2px]"
								:class="g.status === 'success' ? 'text-ok' : 'text-danger'"
							/>
							{{ groupLabel(g) }}
							<span v-if="g.error" class="text-danger ml-2 text-xs">{{
								g.error
							}}</span>
						</td>
						<td
							class="mi-table__num mi-table__end"
							:class="deltaClass(g.eventsCount, g.prevEventsCount)"
						>
							{{ g.eventsCount }}
							<template v-if="deltaLabel(g.eventsCount, g.prevEventsCount) !== '='">
								{{ deltaLabel(g.eventsCount, g.prevEventsCount) }}
							</template>
						</td>
						<td class="mi-table__num mi-table__end">{{ fmtShort(g.finishedAt) }}</td>
						<td>
							<!-- title, not MiTooltip: a run has 1000+ rows -->
							<MiButton
								icon
								size="sm"
								variant="ghost"
								:loading="busyIds.has(g.groupId)"
								:aria-label="`Перезапит групи ${groupLabel(g)}`"
								:title="`Перезапит групи ${groupLabel(g)}`"
								@click="handleRefetch(g)"
							>
								<AppIcon name="ph:arrows-clockwise" size="3.5" />
							</MiButton>
						</td>
					</tr>
				</tbody>
			</MiTable>
		</MiTableWrap>
	</div>
</template>
