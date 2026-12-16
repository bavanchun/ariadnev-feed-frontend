// The view models of the home screen's tiles. A tile never reads a generated API type: a source
// maps the API's data into one of these, and the tile draws it. Times are ISO strings and are
// shown relative to the screen's clock.

import type { HomeTileId } from "./catalogue";

export type Period = "day" | "week" | "month";
export const periods: readonly Period[] = ["day", "week", "month"];

/** A repository as the tiles name it: `owner/name`, drawn with the owner dimmed. */
export type RepoRef = { owner: string; name: string };

/** Today's figures: stars gained, new stories, repositories tracked, and the biggest gainer. */
export type PulseView = {
	starsGained: number;
	newStories: number;
	tracked: number;
	/** How many repositories the star figure sums. */
	sampled: number;
	leader: { repo: RepoRef; gain: number } | null;
};

export type RankedRepo = {
	repo: RepoRef;
	language: string;
	rank: number;
	gain: number;
	/** Percent of the repository's earlier stars that the gain adds; null when it is not shown. */
	growth: number | null;
	/** Cumulative stars on each of the last 30 days. */
	spark: readonly number[];
};
/** Repositories by stars gained in each period, best first. */
export type TopReposView = Record<Period, readonly RankedRepo[]>;

export type RisingRepo = {
	repo: RepoRef;
	growth: number;
	/** Stars gained in 7 days. */
	gain: number;
	spark: readonly number[];
	/** Weekly rank by stars gained, and the week before; null when it was not ranked. */
	rank: number;
	previousRank: number | null;
};
/** Repositories by growth over 7 days, best first. */
export type RisingView = { repos: readonly RisingRepo[]; sampled: number };

export type StoryRow = {
	id: string;
	/** The source or feed name. */
	source: string;
	lang: "vi" | "en";
	title: string;
	publishedAt: string;
};
export type LatestNewsView = { items: readonly StoryRow[] };

export type ReleaseRow = StoryRow & { repo: string; version: string };
export type ReleasesView = { items: readonly ReleaseRow[] };

/** Stars gained this week per language, biggest first. */
export type LanguagesView = {
	rows: readonly { language: string; gain: number }[];
};

export type DigestView = {
	date: string;
	headline: string;
	counts: { stories: number; repos: number; releases: number };
	/** The repositories it covers, by stars gained in 7 days. */
	repos: readonly { repo: RepoRef; gain: number }[];
	/** When the daily snapshot its figures come from was taken. */
	snapshotAt: string;
};

export type VietnameseView = {
	items: readonly StoryRow[];
	feeds: readonly { name: string; perDay: number }[];
};

export type SavedView = {
	repos: readonly {
		repo: RepoRef;
		gainToday: number;
		spark: readonly number[];
	}[];
};

export type LiveEvent = {
	at: string;
	repo: RepoRef;
	from: number;
	to: number;
	gained: number;
};
export type LiveView = {
	/** Rank changes received while the page has been open, newest first. */
	session: readonly LiveEvent[];
	/** Today's biggest rank moves against yesterday. */
	movers: readonly { repo: RepoRef; from: number; to: number }[];
	/** When the figures were loaded. */
	since: string;
};

/** The view model of every tile, by tile id. */
export type HomeTileViews = {
	pulse: PulseView;
	"top-repos": TopReposView;
	rising: RisingView;
	"latest-news": LatestNewsView;
	releases: ReleasesView;
	languages: LanguagesView;
	digest: DigestView;
	vietnamese: VietnameseView;
	saved: SavedView;
	live: LiveView;
};

export type TileView<Id extends HomeTileId> = HomeTileViews[Id];
