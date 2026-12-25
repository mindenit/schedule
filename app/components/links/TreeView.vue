<script setup lang="ts">
import { useLinksStore, type Link } from "~/stores/links"
import type { Subject } from "@mindenit/nurekit"
import type { TEventType } from "~/types/calendar"
import { EVENT_TYPE_COLORS } from "~/constants/calendar"

// ─── Props & emits ────────────────────────────────────────────────────────────

interface Props {
	/** Called when edit icon is clicked on a leaf link. */
	onEditLink?: (link: Link, subjectId: string, eventType: string, subject: Subject) => void
	/** Called when delete icon is clicked on a leaf link. */
	onDeleteLink?: (linkId: string, subjectId: string, eventType: string) => void
}

defineProps<Props>()

const emit = defineEmits<{
	/** Emits the flat list of selected link IDs whenever selection changes. */
	selectionChange: [ids: string[]]
}>()

// ─── Tree node types ──────────────────────────────────────────────────────────

// `label` is what typeahead and the tree see; the rows below draw the rest.
type SubjectNode = {
	kind: "subject"
	id: string
	label: string
	brief: string
	subject: Subject
	children: EventTypeNode[]
}

type EventTypeNode = {
	kind: "eventType"
	id: string
	label: string
	subjectId: string
	subject: Subject
	children: LinkNode[]
}

type LinkNode = {
	kind: "link"
	id: string
	label: string
	url: string
	subjectId: string
	eventType: string
	subject: Subject
}

type TreeNode = SubjectNode | EventTypeNode | LinkNode

// ─── Data ─────────────────────────────────────────────────────────────────────

const linksStore = useLinksStore()
const { trackEvent } = useAnalytics()

const treeItems = computed<SubjectNode[]>(() => {
	return Object.entries(linksStore.links).map(([subjectId, subjectData]) => {
		const subject = subjectData.subject
		const children: EventTypeNode[] = Object.entries(subjectData.events)
			.filter(([, links]) => links.length > 0)
			.map(([eventType, links]) => ({
				kind: "eventType" as const,
				id: `${subjectId}__${eventType}`,
				label: eventType,
				subjectId,
				subject,
				children: links.map((link) => ({
					kind: "link" as const,
					id: link.id,
					label: link.name || link.url,
					url: link.url,
					subjectId,
					eventType,
					subject,
				})),
			}))

		return {
			kind: "subject" as const,
			id: subjectId,
			label: subject.title,
			brief: subject.brief,
			subject,
			children,
		}
	})
})

const isEmpty = computed(() => treeItems.value.length === 0)

// All subject + eventType nodes expanded by default
const expanded = ref(treeItems.value.flatMap((s) => [s.id, ...s.children.map((e) => e.id)]))

// ─── Selection ────────────────────────────────────────────────────────────────

const selected = ref<string[]>([])

const allLinkIds = computed(() =>
	treeItems.value.flatMap((s) => s.children.flatMap((e) => e.children.map((l) => l.id)))
)
const selectedLinkIds = computed(() => allLinkIds.value.filter((id) => selected.value.includes(id)))

const allSelected = computed(
	() => allLinkIds.value.length > 0 && selectedLinkIds.value.length === allLinkIds.value.length
)

// `bubble` checks the parents from the leaves.
function selectAll() {
	selected.value = allLinkIds.value
}

function clearSelection() {
	selected.value = []
}

watch(selectedLinkIds, (ids) => emit("selectionChange", ids))

defineExpose({ selectAll, clearSelection, allSelected, isEmpty })
</script>

<template>
	<MiEmptyState v-if="isEmpty" heading="Немає збережених посилань">
		Додайте посилання до занять через календар
	</MiEmptyState>

	<MiTree
		v-else
		v-model:expanded="expanded"
		v-model:selected="selected"
		:items="treeItems"
		aria-label="Збережені посилання"
		checkbox
		propagate
		bubble
	>
		<template #default="{ rows }">
			<MiTreeItem
				v-for="row in rows"
				:key="row.id"
				v-slot="{ node: treeNode, toggle }"
				:row="row"
			>
				<template v-for="node in [treeNode as TreeNode]" :key="node.id">
					<!-- Label zone of a parent expands / collapses; the rest of the row selects. -->
					<span v-if="node.kind === 'subject'" class="block" @click.stop="toggle">
						<span class="font-semibold">{{ node.brief }}</span>
						<span class="text-fg-2 ml-2 text-xs">{{ node.label }}</span>
					</span>

					<span v-else-if="node.kind === 'eventType'" class="block" @click.stop="toggle">
						<span
							class="rounded-r1 px-1.5 py-0.5 text-xs font-medium"
							:class="EVENT_TYPE_COLORS[node.label as TEventType] ?? 'bg-fill-1'"
						>
							{{ node.label }}
						</span>
					</span>

					<span v-else class="flex w-full items-center gap-2">
						<span class="min-w-0 flex-1">
							<span class="block truncate">{{ node.label }}</span>
							<a
								:href="node.url"
								target="_blank"
								rel="noopener noreferrer"
								class="text-fg-2 hover:text-fg-1 block truncate text-xs
									transition-colors"
								@click.stop="trackEvent('link_opened')"
							>
								{{ node.url }}
							</a>
						</span>
						<MiTooltip>
							<MiTooltipTrigger>
								<MiButton
									v-if="onEditLink"
									icon
									size="sm"
									variant="ghost"
									:aria-label="`Редагувати посилання ${node.label}`"
									@click.stop="
										onEditLink(
											{ id: node.id, name: node.label, url: node.url },
											node.subjectId,
											node.eventType,
											node.subject
										)
									"
								>
									<AppIcon name="ph:pencil-simple" />
								</MiButton>
							</MiTooltipTrigger>
							<MiTooltipContent>Редагувати</MiTooltipContent>
						</MiTooltip>
						<MiTooltip>
							<MiTooltipTrigger>
								<MiButton
									v-if="onDeleteLink"
									icon
									size="sm"
									variant="ghost"
									class="text-danger"
									:aria-label="`Видалити посилання ${node.label}`"
									@click.stop="
										onDeleteLink(node.id, node.subjectId, node.eventType)
									"
								>
									<AppIcon name="ph:trash" />
								</MiButton>
							</MiTooltipTrigger>
							<MiTooltipContent>Видалити</MiTooltipContent>
						</MiTooltip>
					</span>
				</template>
			</MiTreeItem>
		</template>
	</MiTree>
</template>
