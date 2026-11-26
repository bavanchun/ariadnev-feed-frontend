import type { LatestNewsView } from "#/features/home/model";
import type {
	FeedPreviewItem,
	FeedPreviewView,
} from "#/features/landing/model";
import type { FeedItemView, FeedPageView } from "./model";

/** How many stories the latest-news tile and the landing preview show. */
export const PREVIEW_ITEM_COUNT = 5;

const isLanguage = (value: string): value is "vi" | "en" =>
	value === "vi" || value === "en";

/** The latest-news tile's rows from a feed page. */
export function toLatestNews(page: FeedPageView): LatestNewsView {
	return {
		items: page.items.flatMap((item) =>
			isLanguage(item.language)
				? [
						{
							id: item.id,
							source: item.source.name,
							lang: item.language,
							title: item.title,
							publishedAt: item.publishedAt,
						},
					]
				: [],
		),
	};
}

function previewItem(item: FeedItemView): FeedPreviewItem | null {
	if (!isLanguage(item.language)) return null;
	return {
		id: item.id,
		title: item.title,
		excerpt: item.excerpt,
		lang: item.language,
		sourceName: item.source.name,
		publishedAt: item.publishedAt,
		// The feed has no points; the row shows none.
		score: null,
		domain: new URL(item.originalUrl).hostname,
	};
}

/** The landing page's feed preview from a feed page. */
export function toLandingPreview(page: FeedPageView): FeedPreviewView {
	return { items: page.items.flatMap((item) => previewItem(item) ?? []) };
}
