<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query"
import type { ProgressChecklistStep } from "@mindenit/ui-vue"
import type { SyncRun } from "~/queries/dash"
import { dashRunGroupsOptions } from "~/queries/dash"
import {
	TRIGGER_LABELS,
	STEP_LABELS,
	fmt,
	fmtShort,
	duration,
	durationMs,
	deltaLabel,
	deltaClass,
	isRemovedSpike,
	groupLabel,
} from "~/composables/useDash"
import { useClipboard } from "@vueuse/core"

const props = defineProps<{
	run: SyncRun
	/** max duration ms across all loaded runs — for sparkbar scaling */
	maxDurationMs: number
	open: boolean
}>()

const emit = defineEmits<{
	toggle: []
}>()

// Groups query — enabled only when accordion is open
const runId = computed(() => (props.open ? props.run.id : null))
const { data: groups, isPending: groupsPending } = useQuery(dashRunGroupsOptions(runId))

// Sparkbar width %
const sparkWidth = computed(() => {
	if (!props.maxDurationMs || !props.run.finishedAt) return 0
	const ms = durationMs(props.run.startedAt, props.run.finishedAt)
	return Math.max(2, Math.round((ms / props.maxDurationMs) * 100))
})

// Fixed StepResult keys, then the optional count-only phantomSkip and manualRefetch
const steps = computed(() => {
	const { phantomSkip, manualRefetch, ...standard } = props.run.steps
	const entries: ProgressChecklistStep[] = (["auditoriums", "groups", "teachers"] as const)
		.filter((key) => standard[key])
		.map((key) => ({
			label: STEP_LABELS[key] ?? key,
			state: standard[key].ok ? "done" : "failed",
			count: `${standard[key].count} оброблено`,
			error: standard[key].error,
		}))
	if (phantomSkip) {
		entries.push({
			label: STEP_LABELS.phantomSkip!,
			state: "done",
			count: `${phantomSkip.count} пропущено`,
		})
	}
	if (manualRefetch) {
		const type = manualRefetch.entityType === "group" ? "Група" : "Викладач"
		entries.push({
			label: `${STEP_LABELS.manualRefetch}: ${type} #${manualRefetch.entityId}`,
			state: manualRefetch.ok ? "done" : "failed",
			count: `${manualRefetch.eventsCount} подій`,
			error: manualRefetch.error,
		})
	}
	return entries
})

// Groups split
const failedGroups = computed(() => groups.value?.filter((g) => g.status === "failed") ?? [])
const successGroups = computed(() => groups.value?.filter((g) => g.status === "success") ?? [])

// Local search for success groups
const successSearch = ref("")
const filteredSuccess = computed(() => {
	const q = successSearch.value.toLowerCase()
	if (!q) return successGroups.value
	return successGroups.value.filter(
		(g) => (g.groupName ?? "").toLowerCase().includes(q) || String(g.groupId).includes(q)
	)
})

// Whether success section is expanded
const showSuccess = ref(false)

// Clipboard helper for errors
const { copy, copied } = useClipboard({ legacy: true })
</script>

<template>
	<div class="border-b last:border-b-0">
		<!-- Collapsed row / trigger -->
		<button
			class="hover:bg-fill-1 flex w-full items-center gap-3 px-4 py-3 text-left
				transition-colors"
			:aria-label="`${open ? 'Згорнути' : 'Розгорнути'} прогін ${fmtShort(run.startedAt)}`"
			:aria-expanded="open"
			@click="emit('toggle')"
		>
			<!-- Status indicator -->
			<span class="shrink-0">
				<AppIcon
					v-if="run.status === 'success'"
					name="ph:check-circle-fill"
					class="text-ok size-4"
				/>
				<MiSpinner v-else-if="run.status === 'running'" size="sm" />
				<AppIcon
					v-else-if="run.status === 'partial'"
					name="ph:warning-fill"
					class="text-warn size-4"
				/>
				<AppIcon v-else name="ph:x-circle-fill" class="text-danger size-4" />
			</span>

			<!-- Start time (replaces raw id in collapsed view) -->
			<span class="text-fg-2 min-w-0 shrink-0 font-mono text-xs">
				{{ fmtShort(run.startedAt) }}
			</span>

			<!-- Sparkbar (duration visual) -->
			<span
				class="bg-fill-1 relative hidden h-2 shrink-0 rounded-full md:block"
				style="width: 80px"
				aria-hidden="true"
			>
				<span
					class="absolute inset-y-0 left-0 rounded-full transition-[width]"
					:class="{
						'bg-ok/60': run.status === 'success',
						'bg-warn/60': run.status === 'partial',
						'bg-danger/60': run.status === 'failed',
						'bg-acc/60': run.status === 'running',
					}"
					:style="{ width: `${sparkWidth}%` }"
				/>
			</span>

			<!-- Duration -->
			<span class="hidden w-20 shrink-0 font-mono text-xs sm:block">
				{{ duration(run.startedAt, run.finishedAt) }}
			</span>

			<!-- Trigger badge -->
			<MiBadge size="sm" class="shrink-0 max-md:hidden">
				{{ TRIGGER_LABELS[run.trigger] ?? run.trigger }}
			</MiBadge>

			<!-- Groups summary -->
			<span class="text-fg-2 hidden shrink-0 text-xs sm:block">
				<span v-if="run.failedGroups" class="text-danger font-medium">
					{{ run.failedGroups }} ✗
				</span>
				<span v-else>{{ run.totalGroups }} груп</span>
			</span>

			<!-- Events delta / spike -->
			<span
				v-if="isRemovedSpike(run)"
				class="text-danger mr-2 ml-auto shrink-0 text-xs font-semibold"
				title="Видалено >5% подій"
			>
				⚠ −{{ run.removedEvents }}
			</span>
			<span v-else class="ml-auto" />

			<!-- Chevron -->
			<AppIcon
				name="ph:caret-down"
				class="text-fg-2 size-4 shrink-0 transition-transform"
				:class="{ 'rotate-180': open }"
			/>
		</button>

		<!-- Expanded content -->
		<div v-if="open" class="space-y-4 px-4 pb-4">
			<!-- Meta row -->
			<div class="text-fg-2 flex flex-wrap gap-x-5 gap-y-1 pt-1 text-xs">
				<span>
					ID:
					<span class="text-fg-1 font-mono">#{{ run.id }}</span>
				</span>
				<span>
					Початок:
					<span class="text-fg-1 font-mono">{{ fmt(run.startedAt) }}</span>
				</span>
				<span>
					Тривалість:
					<span class="text-fg-1 font-mono">
						{{ duration(run.startedAt, run.finishedAt) }}
					</span>
				</span>
				<span>
					Подій:
					<span class="text-fg-1 font-mono">{{ run.totalEvents }}</span>
				</span>
				<span v-if="run.removedEvents">
					Видалено:
					<span
						class="font-mono"
						:class="isRemovedSpike(run) ? 'text-danger font-semibold' : 'text-fg-1'"
					>
						{{ run.removedEvents }}
						{{ isRemovedSpike(run) ? "⚠" : "" }}
					</span>
				</span>
			</div>

			<MiSection heading="Кроки синхронізації" :level="3" :landmark="false">
				<MiProgressChecklist :steps="steps" label="Кроки синхронізації" />
			</MiSection>

			<!-- Groups section -->
			<template v-if="groupsPending">
				<div class="space-y-2">
					<MiSkeleton animation="pulse" class="h-4 w-32" />
					<MiSkeleton animation="pulse" class="h-20 w-full" />
				</div>
			</template>

			<template v-else-if="groups">
				<!-- Failed groups — always shown first, expanded -->
				<div v-if="failedGroups.length" class="space-y-2">
					<p class="text-danger flex items-center gap-1.5 text-xs font-medium">
						<AppIcon name="ph:x-circle" class="size-3.5" />
						Провали ({{ failedGroups.length }})
					</p>
					<div class="space-y-2">
						<div
							v-for="g in failedGroups"
							:key="g.groupId"
							class="border-danger/30 bg-danger-soft rounded-r3 border p-3"
						>
							<div class="mb-1.5 flex items-center justify-between gap-2">
								<span class="text-sm font-medium">{{ groupLabel(g) }}</span>
								<span class="text-fg-2 font-mono text-xs">
									{{ fmt(g.finishedAt) }}
								</span>
							</div>
							<div
								v-if="g.error"
								class="bg-fill-1 text-danger rounded-r1 relative border p-2 pr-10
									font-mono text-xs leading-relaxed"
							>
								<pre class="break-all whitespace-pre-wrap">{{ g.error }}</pre>
								<MiTooltip>
									<MiTooltipTrigger>
										<MiButton
											icon
											size="sm"
											variant="ghost"
											class="absolute top-1 right-1"
											:aria-label="
												copied ? 'Скопійовано!' : 'Копіювати помилку'
											"
											@click="copy(g.error ?? '')"
										>
											<AppIcon
												:name="copied ? 'ph:check' : 'ph:copy'"
												size="3.5"
											/>
										</MiButton>
									</MiTooltipTrigger>
									<MiTooltipContent>Копіювати помилку</MiTooltipContent>
								</MiTooltip>
							</div>
						</div>
					</div>
				</div>

				<!-- Successful groups — collapsed by default -->
				<div v-if="successGroups.length" class="space-y-2">
					<button
						class="text-fg-2 hover:text-fg-1 flex items-center gap-1.5 text-xs
							font-medium transition-colors"
						@click="showSuccess = !showSuccess"
					>
						<AppIcon
							name="ph:caret-right"
							class="size-3.5 transition-transform"
							:class="{ 'rotate-90': showSuccess }"
						/>
						<AppIcon name="ph:check-circle" class="text-ok size-3.5" />
						{{ successGroups.length }} груп успішно
					</button>

					<template v-if="showSuccess">
						<MiSearchField
							v-model="successSearch"
							fill
							placeholder="Пошук групи…"
							aria-label="Пошук групи"
						/>
						<div class="rounded-r3 max-h-64 overflow-y-auto border">
							<div
								v-if="!filteredSuccess.length"
								class="text-fg-2 py-6 text-center text-xs"
							>
								Нічого не знайдено
							</div>
							<template v-else>
								<MiTable aria-label="Успішні групи">
									<thead>
										<tr>
											<th>Група</th>
											<th class="mi-table__end">Подій</th>
										</tr>
									</thead>
									<tbody>
										<tr v-for="g in filteredSuccess" :key="g.groupId">
											<td class="mi-table__name">{{ groupLabel(g) }}</td>
											<td
												class="mi-table__num mi-table__end"
												:class="
													deltaClass(g.eventsCount, g.prevEventsCount)
												"
											>
												{{ g.eventsCount }}
												<template
													v-if="
														deltaLabel(
															g.eventsCount,
															g.prevEventsCount
														) !== '='
													"
												>
													{{
														deltaLabel(g.eventsCount, g.prevEventsCount)
													}}
												</template>
											</td>
										</tr>
									</tbody>
								</MiTable>
							</template>
						</div>
					</template>
				</div>
			</template>
		</div>
	</div>
</template>
