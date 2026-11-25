import { createFileRoute } from "@tanstack/react-router";
import { PreferencesScreen } from "#/features/account/account-screens";

export const Route = createFileRoute("/_app/account/preferences")({
	component: PreferencesScreen,
});
