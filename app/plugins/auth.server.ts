// Tells the client only whether sign-in is configured, so the account UI hides without it.
export default defineNuxtPlugin(() => {
	useState("auth:enabled", () => !!useRuntimeConfig().oauth.zitadel.clientId)
})
