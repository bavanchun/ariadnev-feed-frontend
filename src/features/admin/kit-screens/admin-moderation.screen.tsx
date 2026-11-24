import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { ModerationScreen } from "../moderation-screen";
import { moderationFixture } from "./fixtures/moderation-fixture";

function AdminModerationKitScreen() {
	// No handler is passed: a decision moves the queue on, and nothing is written.
	return <ModerationScreen view={moderationFixture()} />;
}

export const kitScreen: KitScreenEntry = {
	id: "admin-moderation",
	area: "admin",
	order: 30,
	titleKey: m.common_route_admin_moderation,
	prototypeHash: "admin-moderation",
	prototypeRole: "admin",
	layout: "admin",
	dataStage: m.admin_kit_stage,
	Screen: AdminModerationKitScreen,
};
