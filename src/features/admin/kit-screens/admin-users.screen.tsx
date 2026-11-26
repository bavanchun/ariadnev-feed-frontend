import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { UsersScreen } from "../users-screen";
import { usersFixture } from "./fixtures/users-fixture";

function AdminUsersKitScreen() {
	// No handler is passed: in the kit nothing is written.
	return <UsersScreen view={usersFixture()} />;
}

export const kitScreen: KitScreenEntry = {
	id: "admin-users",
	area: "admin",
	order: 40,
	titleKey: m.common_route_admin_users,
	prototypeHash: "admin-users",
	prototypeRole: "admin",
	layout: "admin",
	dataStage: m.admin_kit_stage,
	Screen: AdminUsersKitScreen,
};
