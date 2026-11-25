import { createFileRoute } from "@tanstack/react-router";
import { CollectionsScreen } from "#/features/account/account-screens";

export const Route = createFileRoute("/_app/collections/")({
	component: CollectionsScreen,
});
