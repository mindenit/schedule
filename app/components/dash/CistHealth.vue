<script setup lang="ts">
import type { CistHealth, CistKeyHealth } from "~/queries/dash"
import { fmtRelative } from "~/composables/useDash"

defineProps<{
	health: CistHealth | undefined
	isPending: boolean
	isFetching: boolean
	isError: boolean
}>()

const KEY_STATUS_LABELS: Record<CistKeyHealth["status"], string> = {
	valid: "дійсний",
	rejected: "відхилено",
	unknown: "невідомо",
}

const KEY_STATUS_CLASSES: Record<CistKeyHealth["status"], string> = {
	valid: "text-ok",
	rejected: "text-danger",
	unknown: "text-fg-2",
}

function keyLabel(key: CistKeyHealth) {
	const status = KEY_STATUS_LABELS[key.status]
	return key.reason ? `${status} (${key.reason})` : status
}
</script>

<template>
	<MiCard class="space-y-3">
		<div class="flex items-center justify-between gap-3">
			<h2 class="text-sm font-semibold">Сервери CIST</h2>
			<span v-if="health && !isFetching" class="text-fg-2 text-xs">
				Перевірено: {{ fmtRelative(health.checkedAt) }}
			</span>
			<AppIcon
				v-else-if="isFetching"
				name="ph:arrows-clockwise"
				class="text-fg-2 size-4 animate-spin"
			/>
		</div>

		<MiAlert v-if="isError && !isFetching" tone="danger" heading="Не вдалося перевірити CIST">
			<template #icon><AppIcon name="ph:warning-circle" /></template>
			Спробуйте оновити.
		</MiAlert>

		<div v-if="isPending" class="space-y-2">
			<MiSkeleton animation="pulse" class="h-5 w-full" />
			<MiSkeleton animation="pulse" class="h-5 w-full" />
		</div>

		<template v-else-if="health">
			<MiAlert v-if="health.ambiguous" tone="danger" heading="Усі ключі відхилено">
				<template #icon><AppIcon name="ph:warning-circle" /></template>
				Ключі відкликано або збій авторизації на боці CIST.
			</MiAlert>

			<ul class="divide-y">
				<li
					v-for="server in health.servers"
					:key="server.host"
					class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm first:pt-0
						last:pb-0"
				>
					<span class="flex min-w-0 items-center gap-2">
						<span
							class="size-2.5 shrink-0 rounded-full"
							:class="server.up ? 'bg-ok' : 'bg-danger'"
						/>
						<span class="truncate font-mono">{{ server.host }}</span>
					</span>
					<span class="text-fg-2 text-xs">
						{{ server.up ? `${server.latencyMs ?? "—"} мс` : "недоступний" }}
					</span>
					<span class="ml-auto flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
						<span v-for="key in server.keys" :key="key.index">
							Ключ {{ key.index }}:
							<span :class="KEY_STATUS_CLASSES[key.status]">{{ keyLabel(key) }}</span>
						</span>
					</span>
				</li>
			</ul>
		</template>
	</MiCard>
</template>
