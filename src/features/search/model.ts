export type SearchType = "all" | "repos" | "news" | "digests";

export type SearchRepoHit = {
	/** `owner/name`. */
	id: string;
	href: string;
	description: string;
	/** Net stars gained over the last seven days. */
	weekGain: number;
};

export type SearchNewsHit = {
	id: string;
	href: string;
	title: string;
	language: string;
	sourceName: string;
	publishedAt: string;
};

export type SearchDigestHit = {
	/** `YYYY-MM-DD`. */
	date: string;
	href: string;
	headline: string;
};

/** The matches of one query, grouped as the screen lists them. */
export type SearchView = {
	query: string;
	repos: SearchRepoHit[];
	news: SearchNewsHit[];
	digests: SearchDigestHit[];
};

declare module "#/app/feature-sources" {
	interface FeatureViews {
		search: SearchView;
	}
}
