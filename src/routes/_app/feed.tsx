import { createFileRoute } from "@tanstack/react-router";
import { FeatureScreen } from "#/app/feature-screen";
import { FeedPageScreen } from "#/features/feed/feed-page-screen";
import { FeedUnavailable } from "#/features/feed/feed-unavailable";
import { isFeedPage } from "#/features/feed/model";
import { feedSearchSchema } from "#/features/feed/search";

export const Route = createFileRoute("/_app/feed")({
	validateSearch: feedSearchSchema,
	component: FeedRoute,
});

function FeedRoute() {
	const search = Route.useSearch();
	return (
		<FeatureScreen
			feature="feed"
			params={search}
			unavailable={<FeedUnavailable />}
			render={(view) =>
				isFeedPage(view) ? <FeedPageScreen page={view} params={search} /> : null
			}
		/>
	);
}
