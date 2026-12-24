<script setup lang="ts">
import { useQuery, useQueryClient } from "@tanstack/vue-query"
import type { SyncRun } from "~/queries/dash"
import {
	dashSummaryOptions,
	dashRunsOptions,
	dashFailuresOptions,
	dashTableSizesOptions,
	dashCistHealthOptions,
	DASH_CIST_HEALTH_KEY,
} from "~/queries/dash"
import { durationMs } from "~/composables/useDash"

definePageMeta({ layout: "dash" })
useHead({ title: "Dashboard" })
useServerSeoMeta({ robots: "noindex, nofollow" })

// ── Queries ───────────────────────────────────────────────────────────────────

const isRunning = ref(false)

const {
	data: summary,
	isPending: summaryPending,
	isFetching: summaryFetching,
	isError: summaryError,
} = useQuery(dashSummaryOptions(isRunning))

// Keep isRunning in sync so polling adapts
watchEffect(() => {
	isRunning.value = summary.value?.isRunning ?? false
})

const { data: runs, isPending: runsPending } = useQuery(dashRunsOptions(30))
const { data: failures, isPending: failuresPending } = useQuery(dashFailuresOptions(50))
const { data: tableSizes, isPending: tableSizesPending } = useQuery(dashTableSizesOptions())
const {
	data: cistHealth,
	isPending: cistHealthPending,
	isFetching: cistHealthFetching,
	isError: cistHealthError,
} = useQuery(dashCistHealthOptions())

// ── Refresh ───────────────────────────────────────────────────────────────────

const queryClient = useQueryClient()

async function refresh() {
	await Promise.all([
		queryClient.invalidateQueries({ queryKey: ["dash"] }),
		// Separate root key (see dashCistHealthOptions): refetched only here and on page load.
		// cancelRefetch: false — reuse a probe already in flight instead of starting another against CIST.
		queryClient.refetchQueries({ queryKey: DASH_CIST_HEALTH_KEY }, { cancelRefetch: false }),
	])
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

const tab = ref("runs")

// ── Runs list ─────────────────────────────────────────────────────────────────

// Accordion: which run id is expanded (single)
const openRunId = ref<number | null>(null)

function toggleRun(id: number) {
	openRunId.value = openRunId.value === id ? null : id
}

// Sparkbar: max duration across loaded runs
const maxDurationMs = computed(() => {
	const list = runs.value ?? []
	return Math.max(1, ...list.map((r) => durationMs(r.startedAt, r.finishedAt)))
})

// Status filter
const statusFilter = ref<string>("all")
const filteredRuns = computed(() => {
	const list = runs.value ?? []
	if (statusFilter.value === "all") return list
	return list.filter((r) => r.status === statusFilter.value)
})

// Failure count badge: real backend count.
// shortcut: falls back to the (capped) list length on backends without failingGroups, drop with DashSummary.failingGroups?
const failureCount = computed(() => summary.value?.failingGroups ?? failures.value?.length ?? 0)
</script>

<template>
	<div class="mx-auto w-full max-w-[1400px] space-y-4 py-4">
		<!-- Hero -->
		<DashHero
			:summary="summary"
			:is-pending="summaryPending"
			:is-fetching="summaryFetching || cistHealthFetching"
			:is-error="summaryError"
			:failures-count="failureCount"
			:on-refresh="refresh"
		/>

		<!-- CIST servers / keys -->
		<DashCistHealth
			:health="cistHealth"
			:is-pending="cistHealthPending"
			:is-fetching="cistHealthFetching"
			:is-error="cistHealthError"
		/>

		<!-- Tabs inside one shared card -->
		<MiCard flush>
			<MiTabs v-model="tab">
				<!-- MiTabs keeps every panel mounted; v-if mounts (and fetches) only the open one. -->
				<MiTabsList aria-label="Розділи" class="overflow-x-auto px-2">
					<MiTabsTab value="runs">Прогони</MiTabsTab>
					<MiTabsTab value="failures">
						Провали
						<template v-if="failureCount" #trailing>
							<MiBadge count variant="danger">{{ failureCount }}</MiBadge>
						</template>
					</MiTabsTab>
					<MiTabsTab value="groups">Групи</MiTabsTab>
					<MiTabsTab value="db">База даних</MiTabsTab>
				</MiTabsList>

				<!-- Runs tab -->
				<MiTabsPanel value="runs">
					<template v-if="tab === 'runs'">
						<!-- Filter bar -->
						<div class="flex items-center gap-3 border-b px-4 py-3">
							<p class="text-muted-foreground shrink-0 text-xs font-medium">
								Статус:
							</p>
							<MiDropdown
								v-model="statusFilter"
								size="sm"
								aria-label="Статус"
								class="w-40"
							>
								<MiDropdownItem value="all">Всі</MiDropdownItem>
								<MiDropdownItem value="success">Успіх</MiDropdownItem>
								<MiDropdownItem value="partial">Частковий</MiDropdownItem>
								<MiDropdownItem value="failed">Помилка</MiDropdownItem>
								<MiDropdownItem value="running">Виконується</MiDropdownItem>
							</MiDropdown>
						</div>

						<!-- Run list -->
						<template v-if="runsPending">
							<div class="divide-y">
								<div
									v-for="i in 8"
									:key="i"
									class="flex items-center gap-3 px-4 py-3"
								>
									<MiSkeleton variant="circle" animation="pulse" class="size-4" />
									<MiSkeleton animation="pulse" class="h-3 w-12" />
									<MiSkeleton
										animation="pulse"
										class="hidden h-2 w-20 sm:block"
									/>
									<MiSkeleton
										animation="pulse"
										class="hidden h-3 w-16 sm:block"
									/>
								</div>
							</div>
						</template>

						<template v-else-if="!filteredRuns.length">
							<div class="py-6">
								<AppEmptyState
									icon="ph:list-dashes"
									title="Немає прогонів"
									description="Жодного прогону не відповідає фільтру."
									variant="inline"
								/>
							</div>
						</template>

						<template v-else>
							<!-- Column headers -->
							<div
								class="text-muted-foreground bg-muted/30 flex items-center gap-3
									border-b px-4 py-1.5 text-[11px] font-medium"
							>
								<span class="size-4 shrink-0" aria-hidden="true" />
								<span class="min-w-0 shrink-0">Початок</span>
								<span
									class="hidden shrink-0 md:block"
									style="width: 80px"
									aria-hidden="true"
								/>
								<span class="hidden w-20 shrink-0 sm:block">Тривалість</span>
								<span class="hidden shrink-0 md:inline-flex">Тригер</span>
								<span class="hidden shrink-0 sm:block">Групи</span>
								<span class="ml-auto" aria-hidden="true" />
								<span class="size-4 shrink-0" aria-hidden="true" />
							</div>
							<DashRunItem
								v-for="run in filteredRuns"
								:key="run.id"
								:run="run"
								:max-duration-ms="maxDurationMs"
								:open="openRunId === run.id"
								@toggle="toggleRun(run.id)"
							/>
						</template>
					</template>
				</MiTabsPanel>

				<!-- Failures tab -->
				<MiTabsPanel value="failures" class="px-4 py-4">
					<template v-if="tab === 'failures'">
						<p
							v-if="failures && failureCount > failures.length"
							class="text-muted-foreground mb-3 text-xs"
						>
							Показано {{ failures.length }} з {{ failureCount }}
						</p>
						<DashFailures :failures="failures ?? []" :is-pending="failuresPending" />
					</template>
				</MiTabsPanel>

				<!-- Groups tab -->
				<MiTabsPanel value="groups">
					<template v-if="tab === 'groups'">
						<DashGroups :runs="(runs ?? []) as SyncRun[]" :runs-pending="runsPending" />
					</template>
				</MiTabsPanel>

				<!-- DB tab -->
				<MiTabsPanel value="db">
					<template v-if="tab === 'db'">
						<div class="overflow-x-auto px-4 py-4">
							<DashTableSizes
								:table-sizes="tableSizes ?? []"
								:is-pending="tableSizesPending"
							/>
						</div>
					</template>
				</MiTabsPanel>
			</MiTabs>
		</MiCard>
	</div>
</template>
