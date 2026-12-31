import { NurekitError } from "@mindenit/nurekit"

/** Text safe to show a user: raw error messages are English and technical. */
export function describeError(error: unknown): string {
	const status = error instanceof NurekitError ? error.statusCode : undefined
	if (status === 404) return "Розклад не знайдено."
	if (status === 429) return "Забагато запитів. Спробуйте трохи пізніше."
	if (status && status >= 500) {
		return "Сервер розкладу тимчасово недоступний. Спробуйте пізніше."
	}
	// Browsers throw a TypeError when the request never reaches the server.
	if (error instanceof TypeError) {
		return "Не вдалося з’єднатися з сервером. Перевірте інтернет і спробуйте ще раз."
	}
	return "Щось пішло не так. Спробуйте оновити сторінку."
}
