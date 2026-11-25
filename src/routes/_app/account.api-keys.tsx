import { createFileRoute } from "@tanstack/react-router";
import { ApiKeysScreen } from "#/features/account/account-screens";

export const Route = createFileRoute("/_app/account/api-keys")({
	component: ApiKeysScreen,
});
