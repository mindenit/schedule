<script setup lang="ts">
import type { TableSizeEntry } from "~/queries/dash"

const props = defineProps<{
	tableSizes: TableSizeEntry[]
	isPending: boolean
}>()

// Sort by size descending
const sorted = computed(() => [...props.tableSizes].sort((a, b) => b.sizeBytes - a.sizeBytes))
</script>

<template>
	<div class="space-y-3 pt-2">
		<template v-if="isPending">
			<div class="space-y-2">
				<MiSkeleton v-for="i in 5" :key="i" animation="pulse" class="h-10 w-full" />
			</div>
		</template>

		<template v-else-if="!tableSizes.length">
			<MiEmptyState heading="Немає даних">
				<template #icon><AppIcon name="ph:database" size="xl" /></template>
				Інформація про розміри таблиць недоступна.
			</MiEmptyState>
		</template>

		<template v-else>
			<MiTableWrap label="Розміри таблиць">
				<MiTable aria-label="Розміри таблиць">
					<thead>
						<tr>
							<th>Таблиця</th>
							<th class="mi-table__end">Рядків</th>
							<th class="mi-table__end">Розмір</th>
						</tr>
					</thead>
					<tbody>
						<tr v-for="t in sorted" :key="t.tableName">
							<td class="mi-table__name">{{ t.tableName }}</td>
							<td class="mi-table__num mi-table__end">
								{{ t.rowCount.toLocaleString("uk-UA") }}
							</td>
							<td class="mi-table__num mi-table__end">{{ t.sizePretty }}</td>
						</tr>
					</tbody>
				</MiTable>
			</MiTableWrap>
		</template>
	</div>
</template>
