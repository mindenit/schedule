export default defineEventHandler((event) => getGroupPage(Number(getRouterParam(event, "id"))))
