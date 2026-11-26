import type { FeedItemView } from "../feed/model";

/** A repository that shares topics or a language with the one on screen. */
export type RelatedRepoView = {
	/** `owner/name`. */
	id: string;
	href: string;
	/** In the visitor's language. */
	description: string;
	/** Net stars gained over seven days. */
	weekGain: number;
	/** The star total on each of the last 90 days, oldest first. */
	totals: number[];
};

/** One day of the star flow: stars given and stars taken back. */
export type StarFlowDay = { added: number; removed: number };

/** What the `repositories` feature's source returns for one repository's screen. */
export type RepositoryView = {
	kind: "repository";
	/** `owner/name`. */
	id: string;
	/** In the visitor's language. */
	description: string;
	language: string;
	topics: string[];
	stars: number;
	/** Net stars gained today, over seven days and over thirty. */
	gains: { day: number; week: number; month: number };
	/** The star total on each of the last 90 days, oldest first; the last is today's. */
	totals: number[];
	/** Place by seven-day gain, and the place before it; null when it was not ranked. */
	rank: { current: number; previous: number | null; ranked: number };
	/** The weekly place on each of the last 30 days, oldest first; the last is today's. */
	rankHistory: number[];
	/** New stars and unstars on each of the last 30 days, oldest first. */
	flow: StarFlowDay[];
	/** ISO 8601 time of the last point of every series, which is today. */
	endsOn: string;
	/** ISO 8601 time the figures were last refreshed. */
	updatedAt: string;
	/** ISO 8601 time of the daily star snapshot the figures are counted from. */
	snapshotAt: string;
	/** Stories that mention the repository or its topics, best match first. */
	news: FeedItemView[];
	related: RelatedRepoView[];
};
