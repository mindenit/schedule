export default defineNuxtPlugin((nuxtApp) => {
	const router = useRouter()
	const isLoginFailed = useRoute().query.login === "failed"

	nuxtApp.hook("app:mounted", () => {
		useSyncStore().start()
		if (isLoginFailed) {
			toast.error("Не вдалося увійти", { description: "Спробуйте ще раз трохи згодом" })
		}
	})

	// After useUrlState, which may have replaced the query already.
	onNuxtReady(() => {
		const { login, ...query } = router.currentRoute.value.query
		if (login) router.replace({ query })
	})
})
