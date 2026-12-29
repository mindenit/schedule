// Same-origin relay to the self-hosted Rybbit, so ad-blockers leave analytics alone (the same
// pattern as in mindenit/answers). Only `track` and this site's tracking config go through: the
// backend also serves login and admin routes that must not be reachable from this origin.
// Cookies and Authorization never go upstream.

const TRACK_MAX_BYTES = 8 * 1024
const TIMEOUT_MS = 10_000

const notFound = () => createError({ statusCode: 404, statusMessage: "Not Found" })
const badRequest = () => createError({ statusCode: 400, statusMessage: "Bad Request" })
const tooLarge = () => createError({ statusCode: 413, statusMessage: "Payload Too Large" })

export default defineEventHandler(async (event) => {
	const { rybbitUrl, public: config } = useRuntimeConfig(event)
	const siteId = String(config.rybbitSiteId)
	if (!rybbitUrl || !siteId) throw notFound()

	const path = getRouterParam(event, "path")
	const isTrack = path === "track" && event.method === "POST"
	const isConfig = path === `site/tracking-config/${siteId}` && event.method === "GET"
	if (!isTrack && !isConfig) throw notFound()

	const headers: Record<string, string> = {
		// Rybbit derives the visitor from IP and User-Agent.
		"x-forwarded-for": [
			getRequestHeader(event, "x-forwarded-for"),
			event.node.req.socket.remoteAddress,
		]
			.filter(Boolean)
			.join(", "),
		// Cloudflare in front of Rybbit reports this server as the visitor, so name the real one.
		"x-real-ip":
			getRequestHeader(event, "cf-connecting-ip") ??
			getRequestIP(event, { xForwardedFor: true }) ??
			"",
		"user-agent": getRequestHeader(event, "user-agent") ?? "",
		accept: "application/json",
	}

	let body: string | undefined
	if (isTrack) {
		if (Number(getRequestHeader(event, "content-length")) > TRACK_MAX_BYTES) throw tooLarge()
		const raw = (await readRawBody(event)) ?? ""
		if (Buffer.byteLength(raw) > TRACK_MAX_BYTES) throw tooLarge()
		let payload: { site_id?: unknown; user_id?: unknown }
		try {
			payload = JSON.parse(raw)
		} catch {
			throw badRequest()
		}
		if (payload?.site_id !== siteId) throw badRequest()
		// Only `identify` sets it, and this app never identifies anyone.
		delete payload.user_id
		body = JSON.stringify(payload)
		headers["content-type"] = "application/json"
	}

	const upstream = await fetch(`${rybbitUrl}/api/${path}`, {
		method: event.method,
		headers,
		body,
		signal: AbortSignal.timeout(TIMEOUT_MS),
	}).catch(() => {
		throw createError({ statusCode: 503, statusMessage: "Unavailable" })
	})

	setResponseStatus(event, upstream.status)
	setResponseHeader(
		event,
		"content-type",
		upstream.headers.get("content-type") ?? "application/json"
	)
	setResponseHeader(event, "cache-control", "no-store")
	return upstream.text()
})
