export default defineEventHandler(async () =>
	(await getListedGroups()).map((group) => ({ loc: `/groups/${group.slug}` }))
)
