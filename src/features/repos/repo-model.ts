import type { FeedItemView } from "../feed/model";

/** A repository that shares topics or a language with the one on screen. */
export type RelatedRepoView = {
	/** `owner/name`. */
	id: string;
	href: string;
	/** In the visitor's language. */
	description: string;
	/** Net stars gained over seven days. */
	weekGain: number | null;
	/** The star total on each of the last 90 days, oldest first; null before it was tracked. */
	totals: (number | null)[];
};

/**
 * One day's change in a repository's stars: the net, and the new stars and unstars it is made of
 * where the source can tell them apart. A null net is a day without a stored count: a gap, never
 * a zero.
 */
export type StarFlowDay = {
	net: number | null;
	added?: number;
	removed?: number;
};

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
	gains: { day: number | null; week: number | null; month: number | null };
	/**
	 * The star total on each of the last 90 days, oldest first; the last is today's, and a day
	 * without a snapshot is null.
	 */
	totals: (number | null)[];
	/** ISO 8601 date of the first snapshot. */
	trackedSince: string;
	/**
	 * Place by seven-day gain, and the place before it (null when it was not ranked); the whole
	 * field is null when the repository is not ranked now.
	 */
	rank: { current: number; previous: number | null; ranked: number } | null;
	/** The weekly place on each of the last 30 days, oldest first; null on a day not ranked. */
	rankHistory: (number | null)[];
	/** The change on each of the last 30 days, oldest first. */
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

/** Below this many stars at the start of a period, a percentage says too little to show. */
const minStarsForGrowth = 100;

/** The share a gain makes of the stars the repository had before it, or null when not shown. */
export function growthPercentOf(
	stars: number,
	gain: number | null,
): number | null {
	if (gain === null) return null;
	const start = stars - gain;
	return start >= minStarsForGrowth ? (gain / start) * 100 : null;
}

/**
 * The days on which every series has a value, with their labels, so a chart starts where the
 * history starts and never draws a figure that was not measured.
 */
export function knownDays(
	series: readonly (readonly (number | null | undefined)[])[],
	labels: readonly string[],
): { labels: string[]; series: number[][] } {
	const days = labels
		.map((_, day) => day)
		.filter((day) => series.every((values) => values[day] != null));
	return {
		labels: days.map((day) => labels[day] as string),
		series: series.map((values) => days.map((day) => values[day] as number)),
	};
}

/**
 * How the daily flow is drawn on one scale: new stars above zero and unstars below it where
 * every day has both, and otherwise one net bar, up or down. A day without a count has no bar
 * (null), so the chart leaves a gap there.
 */
export function flowBars(flow: readonly StarFlowDay[]): {
	split: boolean;
	up: number;
	down: number;
	bars: ({ up: number; down: number } | null)[];
} {
	const split = flow.every(
		(day) => day.added !== undefined && day.removed !== undefined,
	);
	const bars = flow.map((day) => {
		if (split) return { up: day.added ?? 0, down: day.removed ?? 0 };
		if (day.net === null) return null;
		return { up: Math.max(0, day.net), down: Math.max(0, -day.net) };
	});
	const known = bars.filter((bar) => bar !== null);
	return {
		split,
		up: Math.max(1, ...known.map((bar) => bar.up)),
		// Unstars keep a floor of one, as the design draws them; net bars need none.
		down: Math.max(split ? 1 : 0, ...known.map((bar) => bar.down)),
		bars,
	};
}

/** The net change over the days that have a count; null when no day has one. */
export function knownNetSum(flow: readonly StarFlowDay[]): number | null {
	const known = flow.flatMap((day) => (day.net === null ? [] : [day.net]));
	return known.length ? known.reduce((a, b) => a + b, 0) : null;
}
