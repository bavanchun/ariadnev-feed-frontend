import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { DigestEdition } from "../digest-edition";
import { DigestMissing } from "../digest-states";
import { digestFixtureEdition } from "./fixtures/digest-editions";

function DigestKitScreen() {
	const edition = digestFixtureEdition();
	return edition ? <DigestEdition edition={edition} /> : <DigestMissing />;
}

export const kitScreen: KitScreenEntry = {
	id: "digest",
	area: "digest",
	order: 10,
	titleKey: m.common_route_digest,
	prototypeHash: "digest",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_8,
	Screen: DigestKitScreen,
};
