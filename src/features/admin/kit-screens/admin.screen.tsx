import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { OverviewScreen } from "../overview-screen";
import { fixtureLive } from "./fixtures/live-stream";
import { overviewFixture } from "./fixtures/overview-fixture";

function AdminKitScreen() {
	// The refresh handler is left out: in the kit nothing is written or reloaded.
	return <OverviewScreen view={overviewFixture()} live={fixtureLive} />;
}

export const kitScreen: KitScreenEntry = {
	id: "admin",
	area: "admin",
	order: 10,
	titleKey: m.common_route_admin,
	prototypeHash: "admin",
	prototypeRole: "admin",
	layout: "admin",
	dataStage: m.admin_kit_stage,
	Screen: AdminKitScreen,
};
