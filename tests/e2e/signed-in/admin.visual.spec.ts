import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";
import { compareWithPrototype, type ViewportName } from "../support/compare";
import { waitForHydration } from "../support/hydration";
import { adminState } from "../support/session-states";
import type { ToleranceTarget } from "../visual/tolerances";

// The eight admin routes as an admin sees them, against the prototype's admin routes with the
// admin role: in both themes, on a desktop and a phone, then axe. It runs only in the signed-in
// project, with the stored session of an admin account: the development admin the sign-in setup
// writes (the backend started with `--dev-admin`), or the file `E2E_ADMIN_STATE` names.
test.use({ storageState: adminState });

const routes: {
	id: string;
	path: string;
	hash: string;
	target: ToleranceTarget;
}[] = [
	{ id: "overview", path: "/admin", hash: "admin", target: "admin-screen" },
	{
		id: "sources",
		path: "/admin/sources",
		hash: "admin-sources",
		target: "admin-sources-screen",
	},
	{
		id: "moderation",
		path: "/admin/moderation",
		hash: "admin-moderation",
		target: "admin-moderation-screen",
	},
	{
		id: "users",
		path: "/admin/users",
		hash: "admin-users",
		target: "admin-users-screen",
	},
	{
		id: "digests",
		path: "/admin/digests",
		hash: "admin-digests",
		target: "admin-digests-screen",
	},
	{
		id: "ingestion",
		path: "/admin/ingestion",
		hash: "admin-ingestion",
		target: "admin-ingestion-screen",
	},
	{
		id: "api",
		path: "/admin/api",
		hash: "admin-api",
		target: "admin-api-screen",
	},
	{
		id: "audit",
		path: "/admin/audit",
		hash: "admin-audit",
		target: "admin-audit-screen",
	},
];

const viewports: ViewportName[] = ["desktop", "phone"];

for (const route of routes) {
	for (const viewport of viewports) {
		for (const theme of ["dark", "light"] as const) {
			test(`the ${route.id} route matches the prototype in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				await compareWithPrototype({
					page,
					productPath: route.path,
					prototypeHash: route.hash,
					region: { product: "main", prototype: "#av-main .screen-host" },
					viewport,
					theme,
					locale: "vi",
					target: route.target,
					session: { role: "admin" },
					freeze: true,
				});
			});
		}
	}

	test(`the ${route.id} route has no accessibility violations`, async ({
		page,
	}) => {
		await page.goto(route.path);
		await waitForHydration(page);
		await expectNoAxeViolations(page);
	});
}
