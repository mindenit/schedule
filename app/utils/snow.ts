/**
 * `count` is what a 1440×900 screen gets. Other screens keep the same density,
 * capped so large monitors do not pay for thousands of flakes.
 */
export function flakeCount(count: number, width: number, height: number): number {
	return Math.round(count * Math.min(2.5, (width * height) / (1440 * 900)))
}

/** Automatic snow runs from 25 December to 7 January, both included (local date). */
export function isSnowSeason(date: Date): boolean {
	const month = date.getMonth()
	const day = date.getDate()
	return (month === 11 && day >= 25) || (month === 0 && day <= 7)
}
