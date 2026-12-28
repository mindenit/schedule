<template>
	<div class="flex h-full flex-col gap-2">
		<!-- Scrolls as one, so short screens keep the lessons readable. -->
		<!-- overflow-x-hidden: the hit area of a small MiButton reaches past the edge and would add a scrollbar. -->
		<div class="flex min-h-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto">
			<SidebarNextClass />
			<SidebarCalendar />
			<SidebarUpcoming />
			<SidebarSession />
		</div>

		<SidebarLegend />

		<ClientOnly>
			<ScheduleEphemeralBanner variant="card" />
		</ClientOnly>

		<NuxtLink
			to="/groups"
			:prefetch="false"
			class="text-fg-2 self-center text-xs hover:underline"
		>
			Усі групи
		</NuxtLink>
	</div>
</template>
