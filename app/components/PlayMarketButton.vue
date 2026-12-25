<script setup lang="ts">
withDefaults(
	defineProps<{
		switchOnMobile?: boolean
		variant?: "image" | "button"
	}>(),
	{
		switchOnMobile: true,
		variant: "image",
	}
)

const { trackEvent } = useAnalytics()

const link = {
	href: "https://play.google.com/store/apps/details?id=com.mindenit.schedule&pcampaignid=web_share",
	target: "_blank",
	rel: "noopener noreferrer",
	onClick: () => trackEvent("play_market_clicked"),
}
</script>

<template>
	<MiButton
		v-if="variant === 'button'"
		v-bind="link"
		variant="outline"
		size="sm"
		class="[@media(max-height:650px)]:hidden"
	>
		<AppIcon name="mingcute:google-play-fill" />
		Google Play
	</MiButton>
	<template v-else>
		<a
			v-bind="link"
			class="flex shrink-0 items-center justify-center [@media(max-height:650px)]:hidden"
			:class="{ 'max-md:hidden': switchOnMobile }"
		>
			<img
				src="/google-play.png"
				alt="Завантажити в Play Market"
				class="h-12 object-contain [@media(max-height:750px)]:h-8
					[@media(max-height:850px)]:h-10"
			/>
		</a>
		<MiButton
			v-if="switchOnMobile"
			v-bind="link"
			icon
			class="rounded-r4 bg-card shadow-el2 [--mi-btn-height:48px] md:hidden
				[@media(max-height:650px)]:hidden"
			aria-label="Завантажити в Google Play"
		>
			<AppIcon name="logos:google-play-icon" size="lg" />
		</MiButton>
	</template>
</template>
