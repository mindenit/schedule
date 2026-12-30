/**
 * Ends the Mindenit ID session after the app's own session is cleared. Without it the next
 * person on this device would be signed straight back in.
 */
export default defineEventHandler((event) => {
	const { clientId, redirectURL } = useRuntimeConfig(event).oauth.zitadel
	if (!clientId) return sendRedirect(event, "/")

	const home = new URL("/", redirectURL || getRequestURL(event)).href
	const query = new URLSearchParams({ client_id: clientId, post_logout_redirect_uri: home })
	return sendRedirect(event, getMindenitIdUrl(`/oidc/v1/end_session?${query}`))
})
