import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { SourcesScreen } from "../sources-screen";
import { sourcesFixture } from "./fixtures/sources-fixture";

function AdminSourcesKitScreen() {
	// No handler is passed: in the kit nothing is written.
	return <SourcesScreen view={sourcesFixture()} />;
}

export const kitScreen: KitScreenEntry = {
	id: "admin-sources",
	area: "admin",
	order: 20,
	titleKey: m.common_route_admin_sources,
	prototypeHash: "admin-sources",
	prototypeRole: "admin",
	layout: "admin",
	dataStage: m.admin_kit_stage,
	Screen: AdminSourcesKitScreen,
};
