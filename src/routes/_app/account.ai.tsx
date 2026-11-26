import { createFileRoute } from "@tanstack/react-router";
import { AiKeysScreen } from "#/features/account/account-screens";

export const Route = createFileRoute("/_app/account/ai")({
	component: AiKeysScreen,
});
