import { createFileRoute } from "@tanstack/react-router";
import { SavedScreen } from "#/features/account/account-screens";

export const Route = createFileRoute("/_app/saved")({
	component: SavedScreen,
});
