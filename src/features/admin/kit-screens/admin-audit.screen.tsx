import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { AuditScreen } from "../audit-screen";
import { auditFixture } from "./fixtures/audit-fixture";

function AdminAuditKitScreen() {
	// No handler is passed: in the kit nothing is exported.
	return <AuditScreen view={auditFixture()} />;
}

export const kitScreen: KitScreenEntry = {
	id: "admin-audit",
	area: "admin",
	order: 80,
	titleKey: m.common_route_admin_audit,
	prototypeHash: "admin-audit",
	prototypeRole: "admin",
	layout: "admin",
	dataStage: m.admin_kit_stage,
	Screen: AdminAuditKitScreen,
};
