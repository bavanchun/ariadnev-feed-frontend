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
	/** In the visitor's language. */
	description: string;
	stars: number;
	/** Net stars gained in each period. */
	gains: ByPeriod<number>;
	/** Stars lost to unstarring in each period, so new stars are the net gain plus these. */
	unstars: ByPeriod<number>;
	/** Place in the previous period's ranking, or null when the repository was not ranked. */
	previousRanks: ByPeriod<number | null>;
	/** The star total on each of the last 90 days, oldest first. */
	trend: number[];
};

/** What the `rankings` feature's source returns. */
export type RankingsView = {
	kind: "rankings";
	repos: RankedRepoView[];
	/** ISO 8601 time of the star snapshot the figures come from. */
	snapshotAt: string;
	/** ISO 8601 time the page was last refreshed. */
	updatedAt: string;
};

declare module "#/app/feature-sources" {
	interface FeatureViews {
		rankings: RankingsView;
	}
}
