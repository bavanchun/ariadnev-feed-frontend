import { createFileRoute } from "@tanstack/react-router";
import { ImportStarsScreen } from "#/features/account/account-screens";

export const Route = createFileRoute("/_app/import-stars")({
	component: ImportStarsScreen,
});
