// Ukrainian national transliteration (2010), without the word-position variants.
const LATIN: Record<string, string> = {
	...{ а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ye", ж: "zh", з: "z" },
	...{ и: "y", і: "i", ї: "yi", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p" },
	...{ р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch" },
	...{ ь: "", ю: "yu", я: "ya", ы: "y", э: "e", ё: "e", ъ: "", "'": "", "’": "", ʼ: "" },
}

export const slugify = (name: string) =>
	Array.from(name.toLowerCase(), (char) => LATIN[char] ?? char)
		.join("")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "")

/** The oldest id keeps the plain slug, so a later namesake does not move its address. */
export function withSlugs(groups: { id: number; name: string }[]) {
	const taken = new Set<string>()
	return groups
		.toSorted((a, b) => a.id - b.id)
		.map(({ id, name }) => {
			let slug = slugify(name)
			if (!slug || taken.has(slug)) slug = [slug, id].filter(Boolean).join("-")
			taken.add(slug)
			return { id, name, slug }
		})
}
