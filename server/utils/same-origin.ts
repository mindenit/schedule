import type { H3Event } from "h3"

export function isSameOrigin(event: H3Event): boolean {
	// Hosts, not origins: behind the TLS proxy this server sees plain http.
	const origin = getRequestHeader(event, "origin")
	const host = getRequestHost(event, { xForwardedHost: true })
	return !!origin && URL.canParse(origin) && new URL(origin).host === host
}
