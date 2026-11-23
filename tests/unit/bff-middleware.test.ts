import { describe, expect, it } from "vitest";
import { parseEnv } from "#/server/env";
import { handleRequest, loadSession } from "#/server/middleware";
import { newSecret, SESSION_COOKIE } from "#/server/session/cookie";
import type { NewSession, SessionStore } from "#/server/session/types";
import { manualClock } from "./bff-support/sqlite-runner";
import { SqliteSessionStore } from "./bff-support/sqlite-store";

const session: NewSession = {
	accessToken: "access",
	accessTokenExpiresAt: 1,
	refreshToken: "refresh",
	idToken: "id",
	user: { displayName: "Ada", githubLogin: "ada", avatarUrl: null, roles: [] },
};

const env = parseEnv({ PUBLIC_ORIGIN: "https://feed.example" });
const page = () =>
	new Response("<html></html>", { headers: { "Content-Type": "text/html" } });

function setup() {
	const clock = manualClock();
	const store = new SqliteSessionStore(clock.now);
	return { clock, store, dependencies: { env, store, now: clock.now } };
}

describe("loadSession", () => {
	it("returns no session without a cookie", async () => {
		const { dependencies } = setup();
		const result = await loadSession(
			new Request("https://feed.example/"),
			dependencies,
		);
		expect(result).toEqual({ session: null, staleCookie: false });
	});

	it("loads the session named by the cookie", async () => {
		const { store, dependencies } = setup();
		const id = newSecret();
		await store.create(id, session);
		const result = await loadSession(
			new Request("https://feed.example/", {
				headers: { Cookie: `${SESSION_COOKIE}=${id}` },
			}),
			dependencies,
		);
		expect(result.session?.id).toBe(id);
		expect(result.session?.record.user.githubLogin).toBe("ada");
	});

	it("flags a cookie whose session is unknown, so the cookie can be removed", async () => {
		const { dependencies } = setup();
		const result = await loadSession(
			new Request("https://feed.example/", {
				headers: { Cookie: `${SESSION_COOKIE}=${newSecret()}` },
			}),
			dependencies,
		);
		expect(result).toEqual({ session: null, staleCookie: true });
	});

	it("treats an unavailable store as no session", async () => {
		const { clock } = setup();
		const down = async () => {
			throw new Error("store down");
		};
		const store: SessionStore = {
			create: down,
			read: down,
			refreshTokens: down,
			touch: down,
			destroy: down,
			putAuthTransaction: down,
			takeAuthTransaction: down,
		};
		const result = await loadSession(
			new Request("https://feed.example/", {
				headers: { Cookie: `${SESSION_COOKIE}=${newSecret()}` },
			}),
			{ store, now: clock.now },
		);
		expect(result).toEqual({ session: null, staleCookie: false });
	});
});

describe("handleRequest", () => {
	it("adds the security headers to a page for a visitor", async () => {
		const { dependencies } = setup();
		const response = await handleRequest(
			new Request("https://feed.example/"),
			dependencies,
			page,
		);
		expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
		expect(response.headers.get("Referrer-Policy")).toBe(
			"strict-origin-when-cross-origin",
		);
		expect(response.headers.get("Content-Security-Policy")).toBe(
			"frame-ancestors 'none'",
		);
		expect(response.headers.get("X-Frame-Options")).toBe("DENY");
		expect(response.headers.get("Cache-Control")).toBeNull();
		expect(await response.text()).toBe("<html></html>");
	});

	it("marks a response for a signed-in visitor private and uncacheable", async () => {
		const { store, dependencies } = setup();
		const id = newSecret();
		await store.create(id, session);
		const response = await handleRequest(
			new Request("https://feed.example/", {
				headers: { Cookie: `${SESSION_COOKIE}=${id}` },
			}),
			dependencies,
			page,
		);
		expect(response.headers.get("Cache-Control")).toBe("private, no-store");
	});

	it("hands the loaded session to the handler", async () => {
		const { store, dependencies } = setup();
		const id = newSecret();
		await store.create(id, session);
		let seen: string | null = null;
		await handleRequest(
			new Request("https://feed.example/", {
				headers: { Cookie: `${SESSION_COOKIE}=${id}` },
			}),
			dependencies,
			(context) => {
				seen = context.session?.id ?? null;
				return page();
			},
		);
		expect(seen).toBe(id);
	});

	it("removes the cookie of a session that no longer exists", async () => {
		const { dependencies } = setup();
		const response = await handleRequest(
			new Request("https://feed.example/", {
				headers: { Cookie: `${SESSION_COOKIE}=${newSecret()}` },
			}),
			dependencies,
			page,
		);
		expect(response.headers.get("Set-Cookie")).toContain("Max-Age=0");
	});

	it("answers 403 Problem Details to a state-changing request without the token", async () => {
		const { dependencies } = setup();
		let called = false;
		const response = await handleRequest(
			new Request("https://feed.example/_serverFn/x", {
				method: "POST",
				headers: { Origin: "https://feed.example" },
			}),
			dependencies,
			() => {
				called = true;
				return page();
			},
		);
		expect(response.status).toBe(403);
		expect(response.headers.get("Content-Type")).toBe(
			"application/problem+json",
		);
		expect(await response.json()).toMatchObject({
			status: 403,
			title: "Forbidden",
		});
		expect(response.headers.get("X-Frame-Options")).toBe("DENY");
		expect(called).toBe(false);
	});

	it("accepts a state-changing request from the app with its session's token", async () => {
		const { store, dependencies } = setup();
		const id = newSecret();
		const record = await store.create(id, session);
		const response = await handleRequest(
			new Request("https://feed.example/_serverFn/x", {
				method: "POST",
				headers: {
					Origin: "https://feed.example",
					Cookie: `${SESSION_COOKIE}=${id}`,
					"X-CSRF-Token": record.csrfToken,
				},
			}),
			dependencies,
			page,
		);
		expect(response.status).toBe(200);
	});

	it("refuses the right token from another origin", async () => {
		const { store, dependencies } = setup();
		const id = newSecret();
		const record = await store.create(id, session);
		const response = await handleRequest(
			new Request("https://feed.example/_serverFn/x", {
				method: "POST",
				headers: {
					Origin: "https://evil.example",
					Cookie: `${SESSION_COOKIE}=${id}`,
					"X-CSRF-Token": record.csrfToken,
				},
			}),
			dependencies,
			page,
		);
		expect(response.status).toBe(403);
	});

	it("falls back to the request's own origin when PUBLIC_ORIGIN is unset", async () => {
		const { store, clock } = setup();
		const id = newSecret();
		const record = await store.create(id, session);
		const response = await handleRequest(
			new Request("http://localhost:3000/x", {
				method: "POST",
				headers: {
					Origin: "http://localhost:3000",
					Cookie: `${SESSION_COOKIE}=${id}`,
					"X-CSRF-Token": record.csrfToken,
				},
			}),
			{ env: parseEnv({}), store, now: clock.now },
			page,
		);
		expect(response.status).toBe(200);
	});
});
