import { homePresets } from "#/features/auth/home-presets";

/** The period a ranking board is read for. */
export type RankPeriod = "day" | "week" | "month";

export type RankRow = {
	/** "owner/name", used in the row's accessible name. */
	id: string;
	owner: string;
	name: string;
	language: string;
	/** In the visitor's language. */
	description: string;
	/** Net stars gained in the period; negative for a loss. */
	gain: number;
	/** Gain as a percentage of the stars at the start of the period. */
	growth: number;
};

/** What the landing's ranking board shows: the top rows of each period. */
export type RankingBoardView = {
	rows: Record<RankPeriod, RankRow[]>;
	/** When the live figures were last updated. */
	updatedAt: string;
	/** How many repositories the rows are ranked among. */
	sampleSize: number;
	/** True when the ranking is a sample of the tracked set, which the meta line then says. */
	sample: boolean;
};

export type FeedPreviewItem = {
	id: string;
	title: string;
	excerpt: string;
	lang: "vi" | "en";
	/** The feed or source name shown on the first badge. */
	sourceName: string;
	publishedAt: string;
	/** Points on the source (Hacker News), or null. */
	score: number | null;
	domain: string;
};

export type FeedPreviewView = { items: FeedPreviewItem[] };

/** The six tiles a landing home preview can hold, each with the figures it shows. */
export type HomePreviewTile =
	| { id: "pulse"; width: number; height: number; total: number }
	| {
			id: "top-repos";
			width: number;
			height: number;
			rows: { id: string; gain: number }[];
	  }
	| {
			id: "rising";
			width: number;
			height: number;
			repo: string;
			growth: number;
	  }
	| {
			id: "latest-news";
			width: number;
			height: number;
			headlines: { title: string; lang: "vi" | "en" }[];
	  }
	| {
			id: "releases";
			width: number;
			height: number;
			repo: string;
			version: string;
			publishedAt: string;
	  }
	| {
			id: "digest";
			width: number;
			height: number;
			date: string;
			headline: string;
	  };

export type HomePreviewView = { tiles: HomePreviewTile[] };

export type DigestPreviewView = {
	date: string;
	headline: string;
	counts: { stories: number; repos: number; releases: number };
	repos: { id: string; gain: number }[];
};

/** The tile sizes of the balanced layout, in the order the home preview draws them. */
export const homePreviewLayout = homePresets[0].tiles.slice(0, 6) as readonly {
	id: HomePreviewTile["id"];
	width: number;
	height: number;
}[];

/** Narrows what a feature source hands over to the shape a preview reads, or null. */
export function isRankingBoardView(view: unknown): view is RankingBoardView {
	const rows = (view as RankingBoardView | null)?.rows;
	return Boolean(rows?.day && rows.week && rows.month);
}
export function isFeedPreviewView(view: unknown): view is FeedPreviewView {
	return Array.isArray((view as FeedPreviewView | null)?.items);
}
export function isHomePreviewView(view: unknown): view is HomePreviewView {
	return Array.isArray((view as HomePreviewView | null)?.tiles);
}
export function isDigestPreviewView(view: unknown): view is DigestPreviewView {
	return Array.isArray((view as DigestPreviewView | null)?.repos);
}

/** The worked example of "how ranking works": a snapshot subtraction, 30 days and the day's jobs. */
export type HowExample = {
	repo: string;
	stars: number;
	netGain: number;
	unstarsToday: number;
	snapshotAt: string;
	firstDay: string;
	/** New stars and unstars of each day, oldest first. */
	days: [added: number, removed: number][];
	jobs: {
		daily: { at: string; durationSec: number; processed: number };
		hourly: { at: string; processed: number };
		tracked: number;
	};
	sampleSize: number;
};
