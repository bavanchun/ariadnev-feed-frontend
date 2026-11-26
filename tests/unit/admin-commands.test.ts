import { describe, expect, it } from "vitest";
import { findRoute, routeManifest } from "#/app/route-manifest";
import { adminPages, adminScreens } from "#/features/admin/admin-screens";

describe("admin pages", () => {
	it("lists the eight screens", () => {
		expect(adminPages.map((page) => page.screen)).toEqual([...adminScreens]);
	});

	it("matches the admin routes of the manifest in path and icon", () => {
		const admin = routeManifest.filter((route) => route.area === "admin");
		expect(adminPages.map((page) => page.path).sort()).toEqual(
			admin.map((route) => route.path).sort(),
		);
		for (const page of adminPages) {
			const route = findRoute(page.path);
			expect(route?.access).toBe("admin");
			expect(route?.layout).toBe("admin");
			expect(route?.icon).toBe(page.icon);
		}
	});
});
