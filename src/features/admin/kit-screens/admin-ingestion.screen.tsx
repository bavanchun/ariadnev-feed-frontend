import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { IngestionScreen } from "../ingestion-screen";
import { ingestionFixture } from "./fixtures/ingestion-fixture";
import { fixtureLive } from "./fixtures/live-stream";

function AdminIngestionKitScreen() {
	// A static snapshot: nothing ticks, and no handler is passed.
	return <IngestionScreen view={ingestionFixture()} live={fixtureLive} />;
}

export const kitScreen: KitScreenEntry = {
	id: "admin-ingestion",
	area: "admin",
	order: 60,
	titleKey: m.common_route_admin_ingestion,
	prototypeHash: "admin-ingestion",
	prototypeRole: "admin",
	layout: "admin",
	dataStage: m.admin_kit_stage,
	Screen: AdminIngestionKitScreen,
};
