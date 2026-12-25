<script setup lang="ts">
import type { DashSummary } from "~/queries/dash"
import { STATUS_LABELS, fmt, fmtRelative } from "~/composables/useDash"

defineProps<{
	summary: DashSummary | undefined
	isPending: boolean
	isFetching: boolean
	isError: boolean
	failuresCount: number
	onRefresh: () => void
}>()
</script>

<template>
	<MiCard class="space-y-4">
		<div class="flex items-center justify-between gap-4">
			<div class="flex min-w-0 items-center gap-3">
				<!-- Live pulse dot -->
				<span class="relative flex size-2.5 shrink-0">
					<span
						v-if="summary?.isRunning"
						class="bg-acc absolute inline-flex h-full w-full animate-ping rounded-full
							opacity-75"
					/>
					<span
						class="relative inline-flex size-2.5 rounded-full"
						:class="{
							'bg-acc': summary?.isRunning,
							'bg-ok': summary?.currentStatus === 'success',
							'bg-warn': summary?.currentStatus === 'partial',
							'bg-danger': summary?.currentStatus === 'failed',
							'bg-fg-4': !summary || summary.currentStatus === 'unknown',
						}"
					/>
				</span>

				<!-- Status text -->
				<template v-if="isPending">
					<MiSkeleton animation="pulse" class="h-5 w-40" />
				</template>
				<template v-else-if="summary">
					<h1 class="truncate text-base font-semibold">
						{{ STATUS_LABELS[summary.currentStatus] ?? summary.currentStatus }}
					</h1>
				</template>
			</div>

			<!-- Refresh button -->
			<MiButton
				variant="outline"
				size="sm"
				:loading="isFetching"
				class="shrink-0"
				@click="onRefresh"
			>
				<AppIcon name="ph:arrows-clockwise" />
				Оновити
			</MiButton>
		</div>

		<div class="space-y-3">
			<!-- Error state -->
			<MiAlert v-if="isError && !isPending" tone="danger" heading="Помилка завантаження">
				<template #icon><AppIcon name="ph:warning-circle" /></template>
				Не вдалося отримати дані з сервера. Спробуйте оновити.
			</MiAlert>

			<!-- Progress bar (only while running) -->
			<template v-if="summary?.isRunning && summary.progress">
				<div class="space-y-1">
					<div class="text-fg-2 flex justify-between text-xs">
						<span>Прогрес</span>
						<span class="font-mono">
							{{ summary.progress.current }} / {{ summary.progress.total }} груп
						</span>
					</div>
					<MiProgress
						:value="summary.progress.current"
						:max="summary.progress.total"
						label="Прогрес"
					/>
				</div>
			</template>

			<!-- Meta row -->
			<div
				v-if="!isPending && summary"
				class="text-fg-2 flex flex-wrap gap-x-4 gap-y-1 text-xs"
			>
				<span v-if="summary.lastSuccessfulRun">
					Останній успіх:
					<span class="text-fg-1 font-medium">
						{{ fmtRelative(summary.lastSuccessfulRun.finishedAt) }}
					</span>
				</span>
				<span v-if="summary.nextCronAt">
					Наступний cron:
					<span class="text-fg-1 font-mono font-medium">
						{{ fmt(summary.nextCronAt) }}
					</span>
				</span>
			</div>

			<!-- Skeleton meta -->
			<template v-if="isPending">
				<div class="flex gap-4">
					<MiSkeleton animation="pulse" class="h-4 w-32" />
					<MiSkeleton animation="pulse" class="h-4 w-40" />
				</div>
			</template>
		</div>
		<MiFacts variant="grid" class="-mx-4 -mb-4 border-t">
			<div class="mi-facts__cell">
				<dt>Прогонів</dt>
				<dd class="mi-facts__num">
					<MiSkeleton v-if="isPending" animation="pulse" class="h-5 w-10" />
					<template v-else>{{ summary?.totalRuns ?? "—" }}</template>
				</dd>
			</div>
			<div class="mi-facts__cell">
				<dt>Провалів груп</dt>
				<dd class="mi-facts__num" :class="{ 'text-danger': failuresCount }">
					<MiSkeleton v-if="isPending" animation="pulse" class="h-5 w-10" />
					<template v-else>{{ failuresCount }}</template>
				</dd>
			</div>
			<div class="mi-facts__cell">
				<dt>Подій</dt>
				<dd class="mi-facts__num">
					<MiSkeleton v-if="isPending" animation="pulse" class="h-5 w-16" />
					<template v-else>
						{{
							(summary?.totalEvents ?? summary?.lastRun?.totalEvents)?.toLocaleString(
								"uk-UA"
							) ?? "—"
						}}
					</template>
				</dd>
			</div>
		</MiFacts>
	</MiCard>
</template>
