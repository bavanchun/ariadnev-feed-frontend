import { describe, expect, it } from "vitest";
import { summarize } from "#/server/session/summary";
import type { SessionRecord } from "#/server/session/types";

const record: SessionRecord = {
	createdAt: 1,
	lastSeenAt: 2,
	accessToken: "access-secret",
	accessTokenExpiresAt: 3,
	refreshToken: "refresh-secret",
	idToken: "id-secret",
	csrfToken: "csrf-secret",
	user: {
		displayName: "Ada Lovelace",
		githubLogin: "ada",
		avatarUrl: "https://avatars.example/ada.png",
		roles: ["admin"],
	},
};

describe("session summary", () => {
	it("is null without a session", () => {
		expect(summarize(null)).toBeNull();
		expect(summarize(undefined)).toBeNull();
	});

	it("holds the four display fields and nothing else", () => {
		expect(summarize(record)).toEqual({
			displayName: "Ada Lovelace",
			githubLogin: "ada",
			avatarUrl: "https://avatars.example/ada.png",
			roles: ["admin"],
		});
	});

	it("carries no token, however it is serialised", () => {
		const text = JSON.stringify(summarize(record));
		for (const secret of [
			"access-secret",
			"refresh-secret",
			"id-secret",
			"csrf-secret",
		]) {
			expect(text).not.toContain(secret);
		}
	});

	it("copies the roles, so a caller cannot change the stored list", () => {
		const summary = summarize(record);
		summary?.roles.push("owner");
		expect(record.user.roles).toEqual(["admin"]);
	});
});
