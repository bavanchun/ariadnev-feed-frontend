/**
 * Lowercase without diacritics, so "dang nhap" finds "Đăng nhập". `đ` has no decomposition and is
 * mapped by hand. Every Vietnamese letter becomes exactly one Latin letter, so a hit index in the
 * normalised text is also the index of the letter in the original.
 */
export function normalize(text: string): string {
	return text
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/đ/g, "d")
		.replace(/Đ/g, "D")
		.toLowerCase();
}

export type Match = { score: number; hits: readonly number[] };

const boundary = /[\s/\-_.]/;

/**
 * How well `query` (already normalised) matches `text`. A run of the query inside the text scores
 * highest, more when it starts a word or the text. A longer query may also match letters in
 * order, as a fallback. Returns null when nothing matches.
 */
export function matchText(query: string, text: string): Match | null {
	if (!query) return { score: 1, hits: [] };
	const haystack = normalize(text);
	const at = haystack.indexOf(query);
	if (at >= 0) {
		const startsWord = at === 0 || boundary.test(haystack[at - 1] ?? "");
		return {
			score: 200 - at + (startsWord ? 60 : 0) - haystack.length * 0.1,
			hits: Array.from({ length: query.length }, (_, i) => at + i),
		};
	}
	if (query.replace(/\s/g, "").length < 3) return null;
	let from = 0;
	let streak = 0;
	let score = 0;
	const hits: number[] = [];
	for (const char of query) {
		if (char === " ") continue;
		const found = haystack.indexOf(char, from);
		if (found < 0) return null;
		streak = found === from ? streak + 1 : 0;
		const startsWord = found === 0 || boundary.test(haystack[found - 1] ?? "");
		score += 1 + streak * 2 + (startsWord ? 4 : 0);
		hits.push(found);
		from = found + 1;
	}
	return { score, hits };
}

/** Splits `text` into runs, marking the letters at `hits`, for highlighting. */
export function splitByHits(
	text: string,
	hits: readonly number[],
): { text: string; hit: boolean }[] {
	if (hits.length === 0) return [{ text, hit: false }];
	const marked = new Set(hits);
	const runs: { text: string; hit: boolean }[] = [];
	let index = 0;
	for (const char of text) {
		const hit = marked.has(index);
		const last = runs.at(-1);
		if (last && last.hit === hit) last.text += char;
		else runs.push({ text: char, hit });
		index += 1;
	}
	return runs;
}
