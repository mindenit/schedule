<script setup lang="ts">
import { NuxtLink } from "#components"

definePageMeta({ layout: "without-navbar" })

const route = useRoute()
const key = String(route.params.slug)
const { data, error } = await useFetch<GroupPage>(`/group-data/${encodeURIComponent(key)}`)

if (error.value || !data.value) {
	const statusCode = error.value?.statusCode === 404 ? 404 : 503
	throw createError({ statusCode, fatal: true })
}

const group = data.value
const { id } = group

// Old numeric addresses and other spellings move to the one address.
if (key !== group.slug) {
	await navigateTo(
		{ path: `/groups/${group.slug}`, query: route.query },
		{ redirectCode: 301, replace: true }
	)
}

useSeo({
	title: `Розклад групи ${group.name} — ХНУРЕ`,
	description: `Розклад занять групи ${group.name} ХНУРЕ: найближчі пари, предмети та викладачі.`,
})

useSchemaOrg([
	defineBreadcrumb({
		itemListElement: [
			{ name: "Головна", item: "/" },
			{ name: "Групи", item: "/groups" },
			{ name: group.name },
		],
	}),
])

// Fixed zone, so the server and every browser print the same times.
const dayFormat = new Intl.DateTimeFormat("uk-UA", {
	timeZone: "Europe/Kyiv",
	weekday: "long",
	day: "numeric",
	month: "long",
})
const timeFormat = new Intl.DateTimeFormat("uk-UA", {
	timeZone: "Europe/Kyiv",
	hour: "2-digit",
	minute: "2-digit",
})

// The server's clock is reused while hydrating, so both render the same days.
const now = useState(`group-now-${id}`, () => Date.now())
const today = dayFormat.format(now.value)

const upcoming = group.lessons.filter(
	(l) => l.endedAt * 1000 >= now.value || dayFormat.format(l.startedAt * 1000) === today
)
// With nothing ahead, the server sends the latest past lessons instead.
const days = Object.entries(
	Object.groupBy(upcoming.length ? upcoming : group.lessons, (lesson) =>
		dayFormat.format(lesson.startedAt * 1000)
	)
)

const scheduleStore = useScheduleStore()
const { trackEvent } = useAnalytics()

function openInCalendar() {
	const isNew = !scheduleStore.allSchedules.some((s) => s.type === "group" && s.id === id)
	scheduleStore.addSchedule({ id, name: group.name, type: "group" })
	if (isNew) trackEvent("schedule_added", { type: "group" })
}
</script>

<template>
	<GroupsPageShell>
		<div class="space-y-3">
			<div>
				<h1 class="text-2xl font-semibold">Розклад групи {{ group.name }}</h1>
				<p class="text-fg-2 text-sm">ХНУРЕ</p>
			</div>
			<MiButton
				:as="NuxtLink"
				to="/"
				variant="primary"
				size="lg"
				block
				@click="openInCalendar"
			>
				Відкрити в календарі
			</MiButton>
		</div>

		<p v-if="!upcoming.length" class="text-fg-2 text-sm">
			Найближчих занять поки немає.<template v-if="days.length"> Останні заняття:</template>
		</p>
		<section v-for="[day, lessons] in days" :key="day" class="space-y-2">
			<h2 class="flex items-center gap-2 text-sm font-medium first-letter:uppercase">
				{{ day }}
				<MiBadge v-if="day === today">Сьогодні</MiBadge>
			</h2>
			<ul class="space-y-1.5">
				<li
					v-for="lesson in lessons"
					:key="lesson.id"
					:class="[
						'event-mark bg-card rounded-r2 flex gap-3 border border-l-[3px] p-3 text-sm',
						EVENT_TYPE_BORDERS[lesson.type],
					]"
				>
					<span class="shrink-0 tabular-nums">
						<span class="block">{{ timeFormat.format(lesson.startedAt * 1000) }}</span>
						<!-- Separators for text readers: snippets ignore the line breaks. -->
						<span class="sr-only"> – </span>
						<span class="text-fg-2 block">{{
							timeFormat.format(lesson.endedAt * 1000)
						}}</span>
					</span>
					<span class="sr-only">, </span>
					<span class="min-w-0">
						<span class="block font-medium">{{ lesson.subject }}</span>
						<span class="sr-only">, </span>
						<span class="text-fg-2 block">{{ EVENT_TYPE_LABELS[lesson.type] }}</span>
					</span>
				</li>
			</ul>
		</section>

		<MiAccordion>
			<MiAccordionItem
				v-if="group.subjects.length"
				:heading="`Предмети (${group.subjects.length})`"
			>
				<ul class="list-disc pl-5 text-sm">
					<li v-for="subject in group.subjects" :key="subject.id">{{ subject.name }}</li>
				</ul>
			</MiAccordionItem>
			<MiAccordionItem
				v-if="group.teachers.length"
				:heading="`Викладачі (${group.teachers.length})`"
			>
				<ul class="list-disc pl-5 text-sm">
					<li v-for="teacher in group.teachers" :key="teacher.id">{{ teacher.name }}</li>
				</ul>
			</MiAccordionItem>
		</MiAccordion>

		<nav v-if="group.siblings.length" class="space-y-2" aria-labelledby="siblings">
			<h2 id="siblings" class="text-fg-2 text-sm font-medium">Сусідні групи</h2>
			<ul class="grid grid-cols-2 gap-2 sm:grid-cols-4">
				<li v-for="sibling in group.siblings" :key="sibling.id">
					<NuxtLink
						:to="`/groups/${sibling.slug}`"
						:prefetch="false"
						class="bg-fill-1 rounded-r2 text-fg-1 block truncate px-3 py-2 text-sm"
					>
						{{ sibling.name }}
					</NuxtLink>
				</li>
			</ul>
		</nav>

		<MiButton :as="NuxtLink" to="/groups" variant="ghost" size="sm">
			<AppIcon name="ph:arrow-left" />
			Інші групи
		</MiButton>
	</GroupsPageShell>
</template>
