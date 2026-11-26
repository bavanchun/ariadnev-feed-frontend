import { createFileRoute } from "@tanstack/react-router";
import { ProfileScreen } from "#/features/account/account-screens";

export const Route = createFileRoute("/_app/account/")({
	component: ProfileScreen,
});
