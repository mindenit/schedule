export default defineEventHandler((event) =>
	findGroupPage(getRouterParam(event, "key", { decode: true })!)
)
