import type { SourceKind } from "#/components/ui/display/colour-policy";

/** A link that opens in a browser: only `http` and `https`, so a link can never carry script. */
export type HttpUrl = `http://${string}` | `https://${string}`;

/**
 * The address as an `HttpUrl`, or null for anything else (`javascript:`, `data:`, a relative
 * path, text that is not an address). Mapping code drops the item's link when this returns null.
 */
export function toHttpUrl(value: string): HttpUrl | null {
	try {
		const { protocol } = new URL(value);
		return protocol === "http:" || protocol === "https:"
			? (value as HttpUrl)
			: null;
	} catch {
		return null;
	}
}

/** Where a story is published. `kind` is optional: without it the source's dot is neutral. */
export type FeedSourceView = {
	name: string;
	siteUrl: HttpUrl | null;
	kind?: SourceKind;
};

/**
 * One story of the feed, in the form the screen draws. Times are ISO 8601 text so the model
 * crosses the server-to-browser boundary as plain data. `topics` and the two counts are optional
 * because the first contract has none of them; a row shows only what exists.
 */
export type FeedItemView = {
	id: string;
	title: string;
	originalUrl: HttpUrl;
	source: FeedSourceView;
	/** The story's own language, such as `vi` or `en`. */
	language: string;
	publishedAt: string;
	listedAt: string;
	excerpt: string;
	topics?: string[];
	/** Points the source gave the story. */
	points?: number;
	comments?: number;
};

/** One page of the feed. `prevCursor` is null while the contract offers only `next`. */
export type FeedPageView = {
	items: FeedItemView[];
	nextCursor: string | null;
	prevCursor: string | null;
};

/** What the feed's source returns: a page for the list, one story for a detail screen. */
export type FeedView = FeedPageView | FeedItemView;

export function isFeedPage(view: FeedView): view is FeedPageView {
	return "items" in view;
}

declare module "#/app/feature-sources" {
	interface FeatureViews {
		feed: FeedView;
	}
}
