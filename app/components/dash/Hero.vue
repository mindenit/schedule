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
						class="absolute inline-flex h-full w-full animate-ping rounded-full
							bg-blue-400 opacity-75"
					/>
					<span
						class="relative inline-flex size-2.5 rounded-full"
						:class="{
							'bg-blue-500': summary?.isRunning,
							'bg-green-500': summary?.currentStatus === 'success',
							'bg-yellow-500': summary?.currentStatus === 'partial',
							'bg-red-500': summary?.currentStatus === 'failed',
							'bg-muted-foreground': !summary || summary.currentStatus === 'unknown',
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
				:disabled="isFetching"
				class="shrink-0"
				@click="onRefresh"
			>
				<AppIcon
					name="ph:arrows-clockwise"
					class="size-4 transition-transform"
					:class="{ 'animate-spin': isFetching }"
				/>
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
					<div class="text-muted-foreground flex justify-between text-xs">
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
				class="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs"
			>
				<span v-if="summary.lastSuccessfulRun">
					Останній успіх:
					<span class="text-foreground font-medium">
						{{ fmtRelative(summary.lastSuccessfulRun.finishedAt) }}
					</span>
				</span>
				<span v-if="summary.nextCronAt">
					Наступний cron:
					<span class="text-foreground font-mono font-medium">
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
		<!-- Stats footer -->
		<div class="border-t pt-4">
			<div class="grid grid-cols-3 gap-3 sm:flex sm:gap-0 sm:divide-x">
				<!-- Прогонів -->
				<div class="sm:pr-4">
					<p class="text-muted-foreground mb-0.5 text-xs">Прогонів</p>
					<MiSkeleton v-if="isPending" animation="pulse" class="h-5 w-10" />
					<p v-else class="font-mono text-base font-semibold">
						{{ summary?.totalRuns ?? "—" }}
					</p>
				</div>
				<!-- Провалів груп -->
				<div class="sm:px-4">
					<p class="text-muted-foreground mb-0.5 text-xs">Провалів груп</p>
					<MiSkeleton v-if="isPending" animation="pulse" class="h-5 w-10" />
					<p
						v-else
						class="font-mono text-base font-semibold"
						:class="failuresCount ? 'text-destructive' : ''"
					>
						{{ failuresCount }}
					</p>
				</div>
				<!-- Подій -->
				<div class="sm:pl-4">
					<p class="text-muted-foreground mb-0.5 text-xs">Подій</p>
					<MiSkeleton v-if="isPending" animation="pulse" class="h-5 w-16" />
					<p v-else class="font-mono text-base font-semibold">
						{{
							(summary?.totalEvents ?? summary?.lastRun?.totalEvents)?.toLocaleString(
								"uk-UA"
							) ?? "—"
						}}
					</p>
				</div>
			</div>
		</div>
	</MiCard>
</template>
