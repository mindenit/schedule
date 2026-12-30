// Same-origin relay to schedule-api's /api/me: the browser holds only the sealed session cookie,
// the access token is added here. Built from scratch instead of `proxyRequest`, so our cookie
// never goes upstream and upstream cookies cannot replace a refreshed session.

const MAX_BYTES = 1024 * 1024
const TIMEOUT_MS = 15_000

const ROUTES = [
	{ path: /^$/, methods: ["GET"] },
	{ path: /^documents$/, methods: ["GET", "DELETE"] },
	{ path: /^documents\/[a-z-]+$/, methods: ["PUT"] },
]

const fail = (statusCode: number, statusMessage: string) =>
	createError({ statusCode, statusMessage })

export default defineEventHandler(async (event) => {
	const path = getRouterParam(event, "path") ?? ""
	const route = ROUTES.find((item) => item.path.test(path))
	if (!route) throw fail(404, "Not Found")
	if (!route.methods.includes(event.method)) throw fail(405, "Method Not Allowed")

	if (event.method !== "GET") {
		// Hosts, not origins: behind the TLS proxy this server sees plain http.
		const origin = getRequestHeader(event, "origin")
		const host = getRequestHost(event, { xForwardedHost: true })
		if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
			throw fail(403, "Forbidden")
		}
	}

	const { user } = await getUserSession(event)
	if (!user) throw fail(401, "Unauthorized")
	// Another tab may have switched accounts: this tab's data must not reach the new one.
	if (path && getRequestHeader(event, "x-user-id") !== user.id) {
		throw fail(412, "Precondition Failed")
	}

	let body: string | undefined
	if (event.method === "PUT") {
		if (Number(getRequestHeader(event, "content-length")) > MAX_BYTES) {
			throw fail(413, "Payload Too Large")
		}
		body = (await readRawBody(event)) ?? ""
		if (Buffer.byteLength(body) > MAX_BYTES) throw fail(413, "Payload Too Large")
	}

	const accessToken = await getAccessToken(event)
	const { apiBaseUrl } = useRuntimeConfig(event)

	const upstream = await fetch(`${apiBaseUrl.replace(/\/$/, "")}/api/me${path && `/${path}`}`, {
		method: event.method,
		headers: {
			authorization: `Bearer ${accessToken}`,
			accept: "application/json",
			...(body !== undefined && { "content-type": "application/json" }),
		},
		body,
		signal: AbortSignal.timeout(TIMEOUT_MS),
	}).catch(() => {
		throw fail(503, "Unavailable")
	})

	setResponseStatus(event, upstream.status)
	setResponseHeader(
		event,
		"content-type",
		upstream.headers.get("content-type") ?? "application/json"
	)
	const retryAfter = upstream.headers.get("retry-after")
	if (retryAfter) setResponseHeader(event, "retry-after", Number(retryAfter))
	return upstream.text()
})
