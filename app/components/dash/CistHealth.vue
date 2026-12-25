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
	<MiSection
		heading="Сервери CIST"
		:description="
			health && !isFetching ? `Перевірено: ${fmtRelative(health.checkedAt)}` : undefined
		"
	>
		<template v-if="isFetching" #actions><MiSpinner size="sm" /></template>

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

			<MiList as="ul">
				<MiListRow v-for="server in health.servers" :key="server.host" as="li">
					<MiStatusDot :variant="server.up ? 'ok' : 'danger'" />
					<span class="mi-list__text">
						<span class="mi-list__title truncate font-mono">{{ server.host }}</span>
						<span class="mi-list__sub flex flex-wrap gap-x-3">
							<span v-for="key in server.keys" :key="key.index">
								Ключ {{ key.index }}:
								<span :class="KEY_STATUS_CLASSES[key.status]">{{
									keyLabel(key)
								}}</span>
							</span>
						</span>
					</span>
					<span class="mi-list__value">
						{{ server.up ? `${server.latencyMs ?? "—"} мс` : "недоступний" }}
					</span>
				</MiListRow>
			</MiList>
		</template>
	</MiSection>
</template>
