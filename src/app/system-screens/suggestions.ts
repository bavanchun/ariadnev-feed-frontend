// Which pages to offer on the 404. The ranking is the prototype's (screens/landing.js): an edit
// distance between what was typed and each page's name, where a word that starts the name or
// holds it only counts when it covers most of it, so a short word never matches a long name.

/** The farthest a candidate may be, 0 (same) to 1 (unrelated), and still be offered. */
export const suggestMax = 0.3;

function distance(a: string, b: string): number {
	if (!a.length) return b.length;
	if (!b.length) return a.length;
	let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
	for (let i = 1; i <= a.length; i++) {
		const current = [i];
		for (let j = 1; j <= b.length; j++) {
			current[j] = Math.min(
				(previous[j] as number) + 1,
				(current[j - 1] as number) + 1,
				(previous[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1),
			);
		}
		previous = current;
	}
	return previous[b.length] as number;
}

/** How far a typed word is from a candidate key, 0 (same) to 1 (unrelated). */
export function closeness(word: string, key: string): number {
	if (word === key) return 0;
	const shorter = Math.min(word.length, key.length);
	const longer = Math.max(word.length, key.length);
	if (
		shorter >= 4 &&
		shorter / longer >= 0.6 &&
		(key.startsWith(word) || word.startsWith(key))
	) {
		return 0.1;
	}
	return distance(word, key) / longer;
}

/** The page name a path stands for: `/repos/a/b` is `repos-a-b`. */
export function nameOfPath(pathname: string): string {
	return pathname.split("/").filter(Boolean).join("-").toLowerCase();
}

/** What to search for when nothing matches: the words of the address. */
export function searchTextOf(pathname: string): string {
	return nameOfPath(pathname).replace(/[-_]+/g, " ").trim();
}

export type Candidate = { id: string };

/**
 * Up to three candidates close to what was typed, closest first. Each candidate is compared by
 * its whole id and by each hyphen-separated word of four letters or more ("account-privacy" is
 * also found as "privacy"); the typed name is compared whole and word by word too.
 */
export function suggest<T extends Candidate>(
	pathname: string,
	candidates: readonly T[],
	limit = 3,
): T[] {
	const typed = nameOfPath(pathname);
	if (!typed) return [];
	const words = [
		typed,
		...typed
			.split(/[-_]+/)
			.filter((word) => word.length >= 4 && word !== typed),
	];
	const scored = candidates
		.flatMap((candidate) => {
			const keys = [
				candidate.id,
				...candidate.id
					.split("-")
					.filter((part) => part.length >= 4 && part !== candidate.id),
			];
			return keys
				.filter((key) => key.length >= 3 || words.includes(key))
				.map((key) => ({
					candidate,
					score: Math.min(...words.map((word) => closeness(word, key))),
				}));
		})
		.filter((entry) => entry.score <= suggestMax)
		.sort((a, b) => a.score - b.score);
	const seen = new Set<string>();
	const out: T[] = [];
	for (const { candidate } of scored) {
		if (!seen.has(candidate.id) && out.length < limit) {
			seen.add(candidate.id);
			out.push(candidate);
		}
	}
	return out;
}
