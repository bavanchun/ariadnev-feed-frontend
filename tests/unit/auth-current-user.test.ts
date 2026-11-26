import { describe, expect, it } from "vitest";
import { isAdmin } from "#/app/access";
import {
	rolesFromBody,
	summaryFromCurrentUser,
} from "#/server/auth/current-user";
import { summarize } from "#/server/session/summary";
import type { SessionRecord } from "#/server/session/types";

const base = {
	displayName: "Ada",
	githubLogin: "ada",
	avatarUrl: null as string | null,
};

describe("roles from the current user", () => {
	it("gives no roles for a body without the member, and no one is an admin", () => {
		const user = summaryFromCurrentUser(base);
		expect(user.roles).toEqual([]);
		const summary = summarize({ user } as SessionRecord);
		expect(isAdmin(summary)).toBe(false);
	});

	it.each([
		["a string", "admin"],
		["an object", { admin: true }],
		["null", null],
		["a number", 1],
	])("gives no roles when the member is %s", (_name, roles) => {
		expect(rolesFromBody({ ...base, roles })).toEqual([]);
	});

	it("keeps the text entries of a list and drops the rest", () => {
		expect(
			rolesFromBody({ ...base, roles: ["admin", 3, null, "editor"] }),
		).toEqual(["admin", "editor"]);
	});

	it("takes the roles of the API and nothing else, and drops an avatar that is not http", () => {
		const user = summaryFromCurrentUser({
			...base,
			roles: ["admin"],
			avatarUrl: "javascript:alert(1)",
		});
		expect(user.roles).toEqual(["admin"]);
		expect(user.avatarUrl).toBeNull();
	});
});
