import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { DigestEdition } from "../digest-edition";
import { DigestMissing } from "../digest-states";
import { digestFixtureEdition } from "./fixtures/digest-editions";

const day = "2026-11-22";

function DigestDayKitScreen() {
	const edition = digestFixtureEdition(day);
	return edition ? (
		<DigestEdition edition={edition} />
	) : (
		<DigestMissing day={day} />
	);
}

export const kitScreen: KitScreenEntry = {
	id: "digest-day",
	area: "digest",
	order: 20,
	titleKey: m.common_route_digest_day,
	prototypeHash: "digest-20261122",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_8,
	Screen: DigestDayKitScreen,
};
