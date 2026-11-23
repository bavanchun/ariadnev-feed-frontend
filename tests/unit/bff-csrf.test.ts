import { describe, expect, it } from "vitest";
import { type CsrfInput, checkCsrf, isStateChanging } from "#/server/csrf";

const base: CsrfInput = {
	origin: "https://feed.example",
	secFetchSite: null,
	headerToken: "token-a",
	expectedOrigin: "https://feed.example",
	sessionToken: "token-a",
};

describe("isStateChanging", () => {
	it("treats GET, HEAD and OPTIONS as safe and everything else as changing", () => {
		for (const method of ["GET", "HEAD", "OPTIONS", "get"]) {
			expect(isStateChanging(method)).toBe(false);
		}
		for (const method of ["POST", "PUT", "PATCH", "DELETE", "post"]) {
			expect(isStateChanging(method)).toBe(true);
		}
	});
});

describe("checkCsrf", () => {
	it("accepts the app's origin with the session's token", () => {
		expect(checkCsrf(base)).toEqual({ ok: true });
	});

	it("accepts Sec-Fetch-Site: same-origin when the browser sends no Origin", () => {
		expect(
			checkCsrf({ ...base, origin: null, secFetchSite: "same-origin" }),
		).toEqual({ ok: true });
	});

	it("rejects another origin", () => {
		expect(checkCsrf({ ...base, origin: "https://evil.example" })).toEqual({
			ok: false,
			reason: "origin",
		});
	});

	it("rejects a cross-site or absent origin signal", () => {
		expect(
			checkCsrf({ ...base, origin: null, secFetchSite: "cross-site" }).ok,
		).toBe(false);
		expect(
			checkCsrf({ ...base, origin: null, secFetchSite: "same-site" }).ok,
		).toBe(false);
		expect(checkCsrf({ ...base, origin: null, secFetchSite: null }).ok).toBe(
			false,
		);
	});

	it("rejects a missing or wrong token", () => {
		expect(checkCsrf({ ...base, headerToken: null })).toEqual({
			ok: false,
			reason: "token",
		});
		expect(checkCsrf({ ...base, headerToken: "token-b" })).toEqual({
			ok: false,
			reason: "token",
		});
		expect(checkCsrf({ ...base, headerToken: "token-" })).toEqual({
			ok: false,
			reason: "token",
		});
	});

	it("rejects a visitor without a session", () => {
		expect(checkCsrf({ ...base, sessionToken: null })).toEqual({
			ok: false,
			reason: "token",
		});
	});
});
