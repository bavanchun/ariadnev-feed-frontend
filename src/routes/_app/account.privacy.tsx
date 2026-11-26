import { createFileRoute } from "@tanstack/react-router";
import { PrivacyScreen } from "#/features/account/account-screens";

export const Route = createFileRoute("/_app/account/privacy")({
	component: PrivacyScreen,
});
