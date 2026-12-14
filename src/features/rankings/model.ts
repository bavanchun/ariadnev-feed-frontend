import type { RankingsQuery } from "./query";

export const periods = ["day", "week", "month"] as const;
export type Period = (typeof periods)[number];

/** A number for each period the rankings cover. */
export type ByPeriod<T> = Record<Period, T>;

/** One repository in the rankings. */
export type RankedRepoView = {
	/** `owner/name`. */
	id: string;
	href: string;
	language: string;
	/** As published by the repository, or in the visitor's language where the source has it. */
	description: string;
	stars: number;
	/** Place in the ranking of the view's period. */
	rank: number;
	/** Place in the same period's previous ranking, or null when the repository was not ranked. */
	previousRank: number | null;
	/** Net stars gained in each period; null when there is no baseline to measure it from. */
	gains: ByPeriod<number | null>;
	/** Growth over the view's period in percent, or null when it is not shown. */
	growthPercent: number | null;
	/**
	 * Stars lost to unstarring in each period, so new stars are the net gain plus these. Absent
	 * when the source cannot tell the two apart.
	 */
	unstars?: ByPeriod<number> | undefined;
	/** As `previousRank`, for each period; a period other than the view's may be null. */
	previousRanks: ByPeriod<number | null>;
	/** The star total on each of the last 90 days, oldest first; null before it was tracked. */
	trend: (number | null)[];
};

/** A period with a published ranking. */
export type PublishedRankings = {
	kind: "rankings";
	state: "published";
	period: Period;
	repos: RankedRepoView[];
	/** How many repositories qualified for this ranking. */
	eligibleCount: number;
	/** How many repositories are tracked. */
	trackedCount: number;
	/** ISO 8601 date the ranking describes. */
	asOf: string;
	/** ISO 8601 time of the star snapshot the figures come from. */
	snapshotAt: string;
	/** ISO 8601 time the page was last refreshed. */
	updatedAt: string;
};

/** A period that has no ranking yet, because too little history has been collected. */
export type CollectingRankings = {
	kind: "rankings";
	state: "collecting";
	period: Period;
	/** ISO 8601 date the first ranking is expected, or null when the source does not say. */
	startsOn: string | null;
};

/** What the `rankings` feature's source returns. */
export type RankingsView = PublishedRankings | CollectingRankings;

/** Text with the diacritics and case taken off, so a query finds Vietnamese words typed plain. */
const fold = (text: string) =>
	text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").toLowerCase();

/**
 * The repositories the query keeps, in the order it asks for. The rank is the source's own; a
 * repository without the figure being sorted by goes last in either direction.
 */
export function rankedRows(
	view: PublishedRankings,
	query: RankingsQuery,
): RankedRepoView[] {
	const words = fold(query.q).split(/\s+/).filter(Boolean);
	const rows = view.repos.filter((repo) => {
		if (query.lang && repo.language !== query.lang) return false;
		const text = fold(`${repo.id} ${repo.language} ${repo.description}`);
		return words.every((word) => text.includes(word));
	});
	const sign = query.dir === "asc" ? 1 : -1;
	const value = (repo: RankedRepoView): number | string | null =>
		({
			rank: repo.rank,
			name: repo.id.toLowerCase(),
			stars: repo.stars,
			gained: repo.gains[view.period],
			growth: repo.growthPercent,
		})[query.sort];
	return rows.sort((a, b) => {
		const x = value(a);
		const y = value(b);
		if (x === null || y === null) {
			return Number(x === null) - Number(y === null) || a.rank - b.rank;
		}
		return (x < y ? -1 : x > y ? 1 : 0) * sign || a.rank - b.rank;
	});
}

declare module "#/app/feature-sources" {
	interface FeatureViews {
		rankings: RankingsView;
	}
}
