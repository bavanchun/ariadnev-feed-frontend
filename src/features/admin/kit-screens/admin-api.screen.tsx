import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { ApiScreen } from "../api-screen";
import { apiFixture } from "./fixtures/api-fixture";

function AdminApiKitScreen() {
	// No handler is passed: in the kit nothing is blocked and no limit changes.
	return <ApiScreen view={apiFixture()} />;
}

export const kitScreen: KitScreenEntry = {
	id: "admin-api",
	area: "admin",
	order: 70,
	titleKey: m.common_route_admin_api,
	prototypeHash: "admin-api",
	prototypeRole: "admin",
	layout: "admin",
	dataStage: m.admin_kit_stage,
	Screen: AdminApiKitScreen,
};
