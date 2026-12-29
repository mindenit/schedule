<script setup lang="ts">
interface Props {
	title?: string
	description?: string
	headline?: string
}

const props = withDefaults(defineProps<Props>(), {
	title: "Розклад занять ХНУРЕ",
	description: "Зручний перегляд розкладу занять для студентів та викладачів.",
	headline: "Mindenit Schedule",
})

const truncate = (str: string, max: number) => {
	if (str.length <= max) return str
	const cut = str.slice(0, max)
	const lastSpace = cut.lastIndexOf(" ")
	return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut) + "…"
}

const displayTitle = computed(() => truncate(props.title, 60))
const displayDescription = computed(() => truncate(props.description, 75))

// Satori renders without the library CSS: MiShape's dark look (step 2 at 24%) copied as hex.
const SHAPES = [
	"left:790px;top:70px;width:170px;height:170px;border-radius:85px;background:rgba(91,155,236,0.24)",
	"left:980px;top:70px;width:150px;height:150px;border-radius:42px;background:rgba(224,168,63,0.24)",
	"left:850px;top:260px;width:280px;height:140px;border-radius:140px 140px 0 0;background:rgba(70,179,166,0.24)",
	"left:790px;top:420px;width:150px;height:150px;border-radius:150px 0 0 0;background:rgba(160,119,216,0.24)",
	"left:970px;top:420px;width:160px;height:140px;border-radius:70px 0 70px 0;background:rgba(91,155,236,0.24)",
	"left:720px;top:270px;width:100px;height:100px;border-radius:50px;border:2px solid rgba(91,155,236,0.55)",
]
</script>

<template>
	<!-- Without border-box the padding is added to the full height and pushes the description off. -->
	<div
		class="relative flex h-full w-full flex-col justify-between bg-[#1c1b1e] p-20"
		style="box-sizing: border-box"
	>
		<div v-for="shape in SHAPES" :key="shape" class="absolute flex" :style="shape" />

		<div class="flex flex-row items-center gap-4">
			<img src="/logo.svg" alt="Mindenit logo" class="size-12" />
			<p
				class="m-0 text-2xl font-semibold text-[#f2f0ed]"
				style="
					font-family:
						Fixel OG,
						sans-serif;
				"
			>
				{{ headline }}
			</p>
		</div>

		<div class="flex w-155 flex-col gap-6">
			<h1
				class="m-0 text-6xl leading-none font-bold text-[#f2f0ed]"
				style="
					font-family:
						Fixel OG,
						sans-serif;
				"
			>
				{{ displayTitle }}
			</h1>
			<p
				class="m-0 text-3xl leading-snug text-[#f2f0ed] opacity-70"
				style="
					font-family:
						Fixel OG,
						sans-serif;
				"
			>
				{{ displayDescription }}
			</p>
		</div>
	</div>
</template>
