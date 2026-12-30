// Signing out also ends the refresh token, so a copied cookie stops working.
export default defineNitroPlugin(() => {
	sessionHooks.hook("clear", async ({ secure }) => {
		if (!secure?.refreshToken) return
		try {
			const response = await postToMindenitId("/oauth/v2/revoke", {
				token: secure.refreshToken,
				token_type_hint: "refresh_token",
			})
			if (!response.ok) throw new Error(`revoke endpoint answered ${response.status}`)
		} catch (error) {
			// The user still gets signed out here.
			console.error("[auth] token revocation failed:", error)
		}
	})
})
