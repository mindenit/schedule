import { defineEventHandler, sendRedirect } from "nuxt/server"

const LOGIN_FAILED = "/?login=failed"

// The library names its generic OpenID Connect handler after Zitadel; the settings are our own.
const createSignIn = () =>
	defineOAuthZitadelEventHandler({
		config: {
			...useRuntimeConfig().mindenitId,
			scope: ["openid", "profile", "email", "offline_access"],
		},
		async onSuccess(event, { user, tokens }) {
			// No id_token: the sealed cookie has to stay under 4 KB.
			await replaceUserSession(event, {
				user: {
					id: user.sub,
					name: user.name || user.preferred_username || user.email || "",
				},
				secure: toSecureSession(tokens),
			})
			return sendRedirect(event, "/")
		},
		onError(event, error) {
			console.error("[auth] sign-in failed:", error.message)
			return sendRedirect(event, LOGIN_FAILED)
		},
	})

export default defineEventHandler(async (event) => {
	try {
		return await createSignIn()(event)
	} catch (error) {
		// Network failures reach here, not onError. Only the message: the error can hold tokens.
		console.error("[auth] sign-in failed:", error instanceof Error ? error.message : "unknown")
		return sendRedirect(event, LOGIN_FAILED)
	}
})
