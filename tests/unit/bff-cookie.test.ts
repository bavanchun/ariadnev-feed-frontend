import { describe, expect, it } from "vitest";
import {
	isSecret,
	newSecret,
	readSessionId,
	SESSION_COOKIE,
	serializeClearedSessionCookie,
	serializeSessionCookie,
} from "#/server/session/cookie";

describe("session cookie", () => {
	const id = newSecret();

	it("is __Host- prefixed, HttpOnly, Secure, SameSite=Lax, Path=/ and has no Domain", () => {
		const cookie = serializeSessionCookie(id);
		expect(cookie.startsWith(`__Host-av-session=${id};`)).toBe(true);
		const attributes = cookie.split("; ").slice(1);
		expect(attributes).toEqual(
			expect.arrayContaining(["Path=/", "HttpOnly", "Secure", "SameSite=Lax"]),
		);
		expect(cookie.toLowerCase()).not.toContain("domain");
		expect(SESSION_COOKIE.startsWith("__Host-")).toBe(true);
	});

	it("lasts as long as the absolute session limit", () => {
		expect(serializeSessionCookie(id)).toContain(
			`Max-Age=${30 * 24 * 60 * 60}`,
		);
	});

	it("is removed with Max-Age=0 and the same attributes", () => {
		const cleared = serializeClearedSessionCookie();
		expect(cleared).toContain("Max-Age=0");
		expect(cleared).toContain("Secure");
		expect(cleared).toContain("HttpOnly");
		expect(cleared.startsWith(`${SESSION_COOKIE}=;`)).toBe(true);
	});

	it("reads the id from a Cookie header among other cookies", () => {
		expect(
			readSessionId(`av-theme=dark; ${SESSION_COOKIE}=${id}; av-motion=auto`),
		).toBe(id);
	});

	it("ignores a missing, empty or malformed value", () => {
		expect(readSessionId(null)).toBeNull();
		expect(readSessionId("av-theme=dark")).toBeNull();
		expect(readSessionId(`${SESSION_COOKIE}=`)).toBeNull();
		expect(readSessionId(`${SESSION_COOKIE}=short`)).toBeNull();
		expect(readSessionId(`${SESSION_COOKIE}=${"a".repeat(44)}`)).toBeNull();
		expect(readSessionId(`other-${SESSION_COOKIE}=${id}`)).toBeNull();
	});
});

describe("secrets", () => {
	it("are 256 random bits in base64url", () => {
		const secret = newSecret();
		expect(secret).toMatch(/^[A-Za-z0-9_-]{43}$/);
		expect(isSecret(secret)).toBe(true);
		expect(newSecret()).not.toBe(secret);
	});
});
