import { isRedirect } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { ForbiddenError } from "#/app/access";
import { guardRoute } from "#/app/guard";
import { adminPages } from "#/features/admin/admin-screens";

const member = { roles: [] };
const memberWithRole = { roles: ["member"] };
const admin = { roles: ["admin"] };
const adminPaths = adminPages.map((page) => page.path);

function at(pathname: string, search: Record<string, unknown> = {}) {
	const searchStr = Object.keys(search).length
		? `?${new URLSearchParams(search as Record<string, string>)}`
		: "";
	return { pathname, searchStr, search };
}

function run(
	viewer: { roles: string[] } | null,
	location: ReturnType<typeof at>,
) {
	try {
		guardRoute({ viewer, location });
		return "allowed";
	} catch (error) {
		if (isRedirect(error)) {
			return {
				to: (error.options as { to?: string }).to,
				search: (error.options as { search?: unknown }).search,
			};
		}
		return error;
	}
}

describe("guardRoute", () => {
	it("sends a guest on a member route to sign-in with the path to return to", () => {
		expect(run(null, at("/saved"))).toEqual({
			to: "/sign-in",
			search: { return: "/saved" },
		});
		expect(run(null, at("/collections/c1", { sort: "new" }))).toEqual({
			to: "/sign-in",
			search: { return: "/collections/c1?sort=new" },
		});
	});

	it("ignores an absolute return URL when sending a member away from a guest-only route", () => {
		expect(
			run(member, at("/sign-in", { return: "https://evil.example" })),
		).toEqual({
			to: "/home",
			search: {},
		});
		expect(run(member, at("/sign-in", { return: "//evil.example" }))).toEqual({
			to: "/home",
			search: {},
		});
		expect(run(member, at("/sign-in", { return: "/saved" }))).toEqual({
			to: "/saved",
			search: {},
		});
	});

	it("throws the 403 for an admin route unless the viewer is an admin", () => {
		expect(run(null, at("/admin"))).toBeInstanceOf(ForbiddenError);
		expect(run(member, at("/admin/users"))).toBeInstanceOf(ForbiddenError);
		expect(run(admin, at("/admin"))).toBe("allowed");
	});

	it("lists all eight admin paths", () => {
		expect(adminPaths).toHaveLength(8);
	});

	it.each(adminPaths)(
		"refuses a signed-in member on %s and lets an admin in",
		(path) => {
			expect(run(member, at(path))).toBeInstanceOf(ForbiddenError);
			expect(run(memberWithRole, at(path))).toBeInstanceOf(ForbiddenError);
			expect(run(admin, at(path))).toBe("allowed");
		},
	);

	it("lets any viewer open a public route and passes an unknown path on to the 404", () => {
		expect(run(null, at("/feed"))).toBe("allowed");
		expect(run(null, at("/nothing-here"))).toBe("allowed");
	});
});
