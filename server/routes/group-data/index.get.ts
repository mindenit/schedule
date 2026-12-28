// Not under `server/api/`: in production `/api` belongs to schedule-api.
export default defineEventHandler(() => getListedGroups())
