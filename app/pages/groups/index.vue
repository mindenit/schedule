<script setup lang="ts">
definePageMeta({ layout: "without-navbar" })

useSeo({
	title: "Розклад груп ХНУРЕ",
	description: "Розклад занять академічних груп ХНУРЕ: знайдіть свою групу та відкрийте розклад.",
})

const { data: groups, error } = await useFetch("/group-data")

if (error.value) {
	throw createError({ statusCode: 503, statusMessage: "Unavailable", fatal: true })
}

// "КІУКІ-23-1" goes under "КІУКІ", newest year first.
const sections = computed(() => {
	const byPrefix = Object.groupBy(groups.value ?? [], (g) => g.name.split("-")[0]!)
	const year = (name: string) => Number(name.split("-")[1]) || 0
	return Object.entries(byPrefix)
		.sort(([a], [b]) => a.localeCompare(b, "uk"))
		.map(([prefix, items]) => ({
			prefix,
			items: items!.toSorted(
				(a, b) =>
					year(b.name) - year(a.name) ||
					a.name.localeCompare(b.name, "uk", { numeric: true })
			),
		}))
})

const query = ref("")
const needle = computed(() => query.value.trim().toLocaleLowerCase("uk"))
const matches = (name: string) => name.toLocaleLowerCase("uk").includes(needle.value)
const hasMatches = computed(() => (groups.value ?? []).some((g) => matches(g.name)))
</script>

<template>
	<GroupsPageShell>
		<h1 class="text-2xl font-semibold">Розклад груп ХНУРЕ</h1>
		<MiSearchField
			v-model="query"
			fill
			placeholder="Пошук групи"
			aria-label="Пошук групи"
			clear-label="Очистити"
		/>
		<p v-if="!hasMatches" class="text-fg-2 text-sm">Таку групу не знайдено.</p>
		<!-- v-show, not v-if: every link stays in the HTML for search engines. -->
		<section
			v-for="section in sections"
			v-show="section.items.some((g) => matches(g.name))"
			:key="section.prefix"
			class="space-y-2"
		>
			<h2 class="text-fg-2 text-sm font-medium">{{ section.prefix }}</h2>
			<ul class="grid grid-cols-1 gap-2 sm:grid-cols-4">
				<li v-for="group in section.items" v-show="matches(group.name)" :key="group.id">
					<NuxtLink
						:to="`/groups/${group.slug}`"
						:prefetch="false"
						class="bg-fill-1 rounded-r2 text-fg-1 block truncate px-3 py-2 text-sm"
					>
						{{ group.name }}
					</NuxtLink>
				</li>
			</ul>
		</section>
	</GroupsPageShell>
</template>
