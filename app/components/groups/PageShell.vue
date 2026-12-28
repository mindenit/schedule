<!-- Header and footer of the public group pages, where visitors from search land. -->
<template>
	<div class="mx-auto w-full max-w-2xl space-y-6">
		<header class="flex items-center justify-between gap-3">
			<TheLogo />
			<ThemeSwitcher />
		</header>
		<slot />
		<footer class="border-line flex flex-wrap items-center gap-2 border-t pt-4">
			<TelegramButton />
			<PlayMarketButton variant="button" />
		</footer>
	</div>
</template>
