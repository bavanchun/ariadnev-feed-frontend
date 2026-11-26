import { m } from "#/i18n/paraglide/messages.js";
import { FeedScreen } from "./feed-screen";
import type { FeedPageView } from "./model";
import { useFeedPages } from "./use-feed-pages";

const noFilters = { topics: [], sources: [], language: "" };

/**
 * The feed as the product shows it once its source exists: the page the route loaded, "Load
 * more" appending the next pages, and the filters disabled with their reason because the
 * contract offers none yet.
 */
export function FeedPageScreen({
	page,
	params,
}: {
	page: FeedPageView;
	params?: object;
}) {
	const pages = useFeedPages(page, params);
	return (
		<FeedScreen
			items={pages.items}
			hasMore={pages.hasMore}
			loading={pages.loading}
			loaded={pages.loaded}
			failed={pages.failed}
			onLoadMore={pages.loadMore}
			filters={{
				scope: "all",
				filters: noFilters,
				options: {},
				reason: m.core_feed_filters_reason(),
			}}
		/>
	);
}
