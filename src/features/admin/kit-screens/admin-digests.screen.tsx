import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { DigestsScreen } from "../digests-screen";
import { digestsFixture } from "./fixtures/digests-fixture";

function AdminDigestsKitScreen() {
	// No handler is passed: in the kit nothing is scheduled or published.
	return <DigestsScreen view={digestsFixture()} />;
}

export const kitScreen: KitScreenEntry = {
	id: "admin-digests",
	area: "admin",
	order: 50,
	titleKey: m.common_route_admin_digests,
	prototypeHash: "admin-digests",
	prototypeRole: "admin",
	layout: "admin",
	dataStage: m.admin_kit_stage,
	Screen: AdminDigestsKitScreen,
};
