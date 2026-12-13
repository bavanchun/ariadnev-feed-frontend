import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/mini";
import { FeatureScreen } from "#/app/feature-screen";
import { rejectUnknownItem } from "#/app/reject-unknown-item";
import { requireParams } from "#/features/core-screens/require-params";
import { FeedItemDetail } from "#/features/feed/feed-item-detail";
import { FeedItemUnavailable } from "#/features/feed/feed-unavailable";
import { isFeedPage } from "#/features/feed/model";

const paramsSchema = z.object({
	itemId: z.string().check(z.minLength(1), z.maxLength(128)),
});

// Not nested under the list route, so the story's screen replaces the list instead of sitting
// inside it; the address is still /feed/<id>.
export const Route = createFileRoute("/_app/feed_/$itemId")({
	beforeLoad: ({ params }) => {
		requireParams(paramsSchema, params);
	},
	loader: ({ context, params }) =>
		rejectUnknownItem(context.queryClient, "feed", { itemId: params.itemId }),
	component: FeedItemRoute,
});

function FeedItemRoute() {
	const { itemId } = Route.useParams();
	return (
		<FeatureScreen
			feature="feed"
			params={{ itemId }}
			loading="detail"
			unavailable={<FeedItemUnavailable />}
			render={(view) =>
				isFeedPage(view) ? null : <FeedItemDetail item={view} />
			}
		/>
	);
}
