import type { H3Event } from "h3"
import type { SecureSessionData } from "#auth-utils"

const REFRESH_BEFORE_MS = 60_000
const KEEP_REFRESHED_MS = 30_000
const TIMEOUT_MS = 10_000

export interface TokenResponse {
	access_token: string
	refresh_token?: string
	expires_in: number
}

/** Mindenit ID (Zitadel) address. A scheme in the config is kept, for a local issuer. */
export function getMindenitIdUrl(path: string): string {
	const domain = useRuntimeConfig().oauth.zitadel.domain ?? ""
	return (/^https?:\/\//.test(domain) ? domain : `https://${domain}`) + path
}

export const toSecureSession = (tokens: TokenResponse): SecureSessionData => ({
	accessToken: tokens.access_token,
	refreshToken: tokens.refresh_token,
	expiresAt: Date.now() + tokens.expires_in * 1000,
})

/** Form POST to a token endpoint, signed with the client secret. */
export function postToMindenitId(path: string, body: Record<string, string>): Promise<Response> {
	const { clientId, clientSecret } = useRuntimeConfig().oauth.zitadel
	return fetch(getMindenitIdUrl(path), {
		method: "POST",
		headers: {
			authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
		},
		body: new URLSearchParams(body),
		signal: AbortSignal.timeout(TIMEOUT_MS),
	})
}

// A refresh token works once, and parallel requests all carry the cookie with the old one.
// shortcut: lives in process memory, move it to a shared store when running several instances.
const refreshes = new Map<string, Promise<SecureSessionData | null>>()

/** New tokens, or null when Mindenit ID no longer accepts the refresh token. */
async function refresh(refreshToken: string): Promise<SecureSessionData | null> {
	const response = await postToMindenitId("/oauth/v2/token", {
		grant_type: "refresh_token",
		refresh_token: refreshToken,
	})
	if (response.ok) {
		const tokens = (await response.json()) as TokenResponse
		return toSecureSession({ ...tokens, refresh_token: tokens.refresh_token ?? refreshToken })
	}
	const { error } = (await response.json().catch(() => ({}))) as { error?: string }
	if (error === "invalid_grant") return null
	throw new Error(`token endpoint answered ${response.status} ${error ?? ""}`)
}

function refreshOnce(refreshToken: string) {
	let pending = refreshes.get(refreshToken)
	if (!pending) {
		pending = refresh(refreshToken)
		refreshes.set(refreshToken, pending)
		const forget = () => refreshes.delete(refreshToken)
		pending.then(() => setTimeout(forget, KEEP_REFRESHED_MS).unref(), forget)
	}
	return pending
}

/**
 * A valid access token of the signed-in user, refreshed when it is about to expire.
 * Throws 401 when the user has to sign in again, 503 (keeping the session) when Mindenit ID is down.
 */
export async function getAccessToken(event: H3Event): Promise<string> {
	const { secure } = await getUserSession(event)
	if (secure && secure.expiresAt - Date.now() > REFRESH_BEFORE_MS) return secure.accessToken

	let refreshed: SecureSessionData | null = null
	if (secure?.refreshToken) {
		try {
			refreshed = await refreshOnce(secure.refreshToken)
		} catch (error) {
			console.error("[auth] token refresh failed:", error)
			throw createError({ statusCode: 503, statusMessage: "Unavailable" })
		}
	}
	if (!refreshed) {
		await clearUserSession(event)
		throw createError({ statusCode: 401, statusMessage: "Unauthorized" })
	}

	await setUserSession(event, { secure: refreshed })
	return refreshed.accessToken
}
