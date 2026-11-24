import type { DigestEditionView } from "./model";

/** Minutes to read an edition at 200 words a minute, never under one. */
export function readingMinutes(edition: DigestEditionView): number {
	const stories = edition.lead
		? [edition.lead, ...edition.stories]
		: edition.stories;
	const words = [
		edition.headline,
		...stories.map((story) => `${story.title} ${story.excerpt}`),
	]
		.join(" ")
		.split(/\s+/).length;
	return Math.max(1, Math.round(words / 200));
}
