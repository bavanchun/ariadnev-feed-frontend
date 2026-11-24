import { useCallback, useState } from "react";
import { findFeatureSource } from "#/app/feature-sources";
import { type FeedItemView, type FeedPageView, isFeedPage } from "./model";

/**
 * The stories of the feed as they grow: the first page the route loaded, then each page
 * "Load more" appends, in order and without a story twice. The next page comes from the feed's
 * source with the cursor the last page ended on.
 */
export function useFeedPages(first: FeedPageView, params?: object) {
	const [extra, setExtra] = useState<FeedItemView[]>([]);
	const [next, setNext] = useState(first.nextCursor);
	const [loading, setLoading] = useState(false);
	const [loaded, setLoaded] = useState(0);
	const [failed, setFailed] = useState(false);

	const loadMore = useCallback(async () => {
		const source = findFeatureSource("feed");
		if (!source || next === null || loading) return;
		setLoading(true);
		setFailed(false);
		try {
			const page = await source.load({ ...params, cursor: next });
			if (!isFeedPage(page))
				throw new Error("The feed returned a story, not a page.");
			const known = new Set([...first.items, ...extra].map((item) => item.id));
			const fresh = page.items.filter((item) => !known.has(item.id));
			setExtra((current) => [...current, ...fresh]);
			setNext(page.nextCursor);
			setLoaded(fresh.length);
		} catch {
			setFailed(true);
		} finally {
			setLoading(false);
		}
	}, [first.items, extra, next, loading, params]);

	return {
		items: [...first.items, ...extra],
		hasMore: next !== null,
		loading,
		loaded,
		failed,
		loadMore,
	};
}
