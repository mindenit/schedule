import { defineEventHandler, sendRedirect } from "nuxt/server"

const LOGIN_FAILED = "/?login=failed"

// If schedule-api rejects the token because its `aud` lacks `mindenit-official`, add the scope
// `urn:zitadel:iam:org:project:id:mindenit-official:aud` (not verified against production).
const signIn = defineOAuthZitadelEventHandler({
	config: { scope: ["openid", "profile", "email", "offline_access"] },
	async onSuccess(event, { user, tokens }) {
		// No id_token: the sealed cookie has to stay under 4 KB.
		await replaceUserSession(event, {
			user: { id: user.sub, name: user.name || user.preferred_username || user.email || "" },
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
		return await signIn(event)
	} catch (error) {
		// Network failures reach here, not onError. Only the message: the error can hold tokens.
		console.error("[auth] sign-in failed:", error instanceof Error ? error.message : "unknown")
		return sendRedirect(event, LOGIN_FAILED)
	}
})
