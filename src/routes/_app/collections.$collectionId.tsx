import { createFileRoute, notFound } from "@tanstack/react-router";
import { CollectionScreen } from "#/features/account/account-screens";
import { isCollectionId } from "#/features/account/collection-id";

export const Route = createFileRoute("/_app/collections/$collectionId")({
	// An address that cannot be a collection's id shows the 404 screen, not an empty collection.
	loader: ({ params }) => {
		if (!isCollectionId(params.collectionId)) throw notFound();
	},
	component: CollectionRoute,
});

function CollectionRoute() {
	const { collectionId } = Route.useParams();
	return <CollectionScreen collectionId={collectionId} />;
}
