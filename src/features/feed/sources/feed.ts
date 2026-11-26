import type { FeatureSource } from "#/app/feature-sources";
import { getFeedItem, getFeedPage } from "../feed-functions";
import type { FeedView } from "../model";
import {
	PREVIEW_ITEM_COUNT,
	toLandingPreview,
	toLatestNews,
} from "../projections";

export const feature = "feed" as const;

/** What a screen asks the feed for; the default is the feed's own page or one story. */
type FeedParams = {
	itemId?: string;
	cursor?: string;
	/** A smaller view of the first page for a screen that is not the feed. */
	projection?: "latest-news" | "landing-preview";
	/** The home tile asking, for tiles that read the feed but are not drawn from it yet. */
	tile?: string;
};

/** Tiles that read the feed but need data it does not have yet (versions, per-feed counts). */
const tilesWithoutData = new Set(["releases", "vietnamese"]);

/**
 * Where the feed's screens read their view model. A screen that is not the feed passes the
 * projection it draws, and checks the shape it got; the view is that screen's own type.
 */
export async function load(params?: unknown): Promise<FeedView> {
	const { itemId, cursor, projection, tile } = (params ?? {}) as FeedParams;
	if (typeof itemId === "string") return getFeedItem({ data: { id: itemId } });
	if (tile !== undefined && tilesWithoutData.has(tile)) return {} as FeedView;
	const projected = projection ?? (tile === "latest-news" ? tile : undefined);
	if (projected) {
		const page = await getFeedPage({
			data: { limit: PREVIEW_ITEM_COUNT },
		});
		return (projected === "latest-news"
			? toLatestNews(page)
			: toLandingPreview(page)) as unknown as FeedView;
	}
	return getFeedPage({ data: { cursor } });
}

export const source: FeatureSource<"feed"> = { feature, load };
