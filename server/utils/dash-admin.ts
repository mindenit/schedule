import type { H3Event } from "h3"

/** Signed in with Mindenit ID as one of `NUXT_ADMIN_IDS`, by a token that is still good. */
export async function isSignedInAdmin(event: H3Event): Promise<boolean> {
	const { adminIds } = useRuntimeConfig(event)
	const ids = String(adminIds)
		.split(",")
		.map((id) => id.trim())
		.filter(Boolean)
	if (!ids.length) return false

	const { user } = await getUserSession(event)
	if (!user || !ids.includes(user.id)) return false
	// The session cookie is sent along from sibling subdomains too.
	if (!["GET", "HEAD"].includes(event.method) && !isSameOrigin(event)) return false

	try {
		// Refreshing fails for a disabled account, long before its cookie expires.
		await getAccessToken(event)
		return true
	} catch {
		return false
	}
}
