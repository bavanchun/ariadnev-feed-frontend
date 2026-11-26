import { describe, expect, it, vi } from "vitest";
import { sessionWithFreshTokens } from "#/server/auth/refresh";
import { signOut } from "#/server/auth/sign-out";
import { newSecret } from "#/server/session/cookie";
import type { NewSession } from "#/server/session/types";
import {
	APP_ORIGIN,
	CLIENT_ID,
	makeIdToken,
	nowSeconds,
	setup,
} from "./bff-support/fake-provider";

const baseSession = (clockNow: number): NewSession => ({
	accessToken: "access-0",
	accessTokenExpiresAt: clockNow + 15 * 60_000,
	refreshToken: "refresh-0",
	idToken: "id-token-0",
	user: { displayName: "Ada", githubLogin: "ada", avatarUrl: null, roles: [] },
});

async function signedIn(environment = setup()) {
	const id = newSecret();
	await environment.store.create(id, baseSession(environment.clock.now()));
	const record = await environment.store.read(id);
	if (!record) throw new Error("session missing");
	return { ...environment, id, record };
}

const rotated = (refresh: string, extra: Record<string, unknown> = {}) => ({
	token_type: "Bearer",
	access_token: "access-1",
	refresh_token: refresh,
	expires_in: 900,
	...extra,
});

describe("refresh", () => {
	it("leaves a token that is good for a while alone", async () => {
		const environment = await signedIn();
		const result = await sessionWithFreshTokens(
			{ id: environment.id, record: environment.record },
			environment.deps,
		);
		expect(result?.accessToken).toBe("access-0");
		expect(environment.provider.calls).toHaveLength(0);
		expect(environment.waited).toHaveLength(0);
	});

	it("redeems the refresh token once the access token is about to end, and stores all three tokens together", async () => {
		const environment = await signedIn();
		environment.clock.advance(15 * 60_000 - 10_000);
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(
				rotated("refresh-1", {
					id_token: makeIdToken({
						iss: "http://localhost:18081/v1/",
						aud: CLIENT_ID,
						sub: "u",
						iat: nowSeconds(),
						exp: nowSeconds() + 900,
					}),
				}),
			),
		);
		const result = await sessionWithFreshTokens(
			{ id: environment.id, record: environment.record },
			environment.deps,
		);
		const [call] = environment.provider.callsTo("/v1/connect/token");
		expect(call?.body.get("grant_type")).toBe("refresh_token");
		expect(call?.body.get("refresh_token")).toBe("refresh-0");
		expect(result?.accessToken).toBe("access-1");
		expect(result?.refreshToken).toBe("refresh-1");
		expect(result?.idToken).not.toBe("id-token-0");
		expect(result?.accessTokenExpiresAt).toBe(
			environment.clock.now() + 900_000,
		);
		expect((await environment.store.read(environment.id))?.refreshToken).toBe(
			"refresh-1",
		);
	});

	it("reads the person again from the API when it refreshes, and stores the new summary with the tokens", async () => {
		const environment = setup({
			fetchCurrentUser: async () => ({
				displayName: "Ada L.",
				githubLogin: "ada",
				avatarUrl: null,
				roles: [],
			}),
		});
		const id = newSecret();
		await environment.store.create(id, baseSession(environment.clock.now()));
		const record = await environment.store.read(id);
		if (!record) throw new Error("session missing");
		environment.clock.advance(15 * 60_000);
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(rotated("refresh-1")),
		);
		const result = await sessionWithFreshTokens(
			{ id, record },
			environment.deps,
		);
		expect(result?.user.displayName).toBe("Ada L.");
		expect((await environment.store.read(id))?.user.displayName).toBe("Ada L.");
	});

	it("still refreshes when the API does not answer for the person", async () => {
		const environment = setup({
			fetchCurrentUser: async () => {
				throw new TypeError("fetch failed");
			},
		});
		const id = newSecret();
		await environment.store.create(id, baseSession(environment.clock.now()));
		const record = await environment.store.read(id);
		if (!record) throw new Error("session missing");
		environment.clock.advance(15 * 60_000);
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(rotated("refresh-1")),
		);
		const result = await sessionWithFreshTokens(
			{ id, record },
			environment.deps,
		);
		expect(result?.refreshToken).toBe("refresh-1");
		expect(result?.user.displayName).toBe("Ada");
	});

	it("keeps the ID token it has when the answer carries none", async () => {
		const environment = await signedIn();
		environment.clock.advance(15 * 60_000);
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(rotated("refresh-1")),
		);
		const result = await sessionWithFreshTokens(
			{ id: environment.id, record: environment.record },
			environment.deps,
		);
		expect(result?.idToken).toBe("id-token-0");
	});

	it("registers the refresh with waitUntil, so a browser that disconnects cannot lose the rotation", async () => {
		const environment = await signedIn();
		environment.clock.advance(15 * 60_000);
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(rotated("refresh-1")),
		);
		await sessionWithFreshTokens(
			{ id: environment.id, record: environment.record },
			environment.deps,
		);
		expect(environment.waited).toHaveLength(1);
		await expect(environment.waited[0]).resolves.toBeUndefined();
	});

	it("registers a failing refresh with waitUntil without leaving it unhandled", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const environment = await signedIn();
		environment.clock.advance(15 * 60_000);
		environment.provider.reply(
			"/v1/connect/token",
			new TypeError("fetch failed"),
		);
		await expect(
			sessionWithFreshTokens(
				{ id: environment.id, record: environment.record },
				environment.deps,
			),
		).rejects.toThrow();
		await expect(environment.waited[0]).resolves.toBeUndefined();
	});

	it("asks the token endpoint once for two requests that find the token stale together", async () => {
		const environment = await signedIn();
		environment.clock.advance(15 * 60_000);
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(rotated("refresh-1")),
		);
		const session = { id: environment.id, record: environment.record };
		const [first, second] = await Promise.all([
			sessionWithFreshTokens(session, environment.deps),
			sessionWithFreshTokens(session, environment.deps),
		]);
		expect(environment.provider.callsTo("/v1/connect/token")).toHaveLength(1);
		expect(first?.refreshToken).toBe("refresh-1");
		expect(second?.refreshToken).toBe("refresh-1");
	});

	it("ends the session when the token endpoint answers invalid_grant", async () => {
		const environment = await signedIn();
		environment.clock.advance(15 * 60_000);
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json({ error: "invalid_grant" }, 400),
		);
		const result = await sessionWithFreshTokens(
			{ id: environment.id, record: environment.record },
			environment.deps,
		);
		expect(result).toBeNull();
		expect(await environment.store.read(environment.id)).toBeNull();
	});

	it.each([
		["a server error", () => new Response("{}", { status: 503 })],
		["a network failure", () => new TypeError("fetch failed")],
	])("keeps the session and its tokens after %s", async (_name, reply) => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const environment = await signedIn();
		environment.clock.advance(15 * 60_000);
		environment.provider.reply("/v1/connect/token", reply());
		await expect(
			sessionWithFreshTokens(
				{ id: environment.id, record: environment.record },
				environment.deps,
			),
		).rejects.toBeDefined();
		const stored = await environment.store.read(environment.id);
		expect(stored?.refreshToken).toBe("refresh-0");
		expect(stored?.accessToken).toBe("access-0");
	});
});

describe("sign-out", () => {
	const request = () =>
		new Request(`${APP_ORIGIN}/auth/sign-out`, { method: "POST" });

	it("revokes the refresh token, destroys the session, clears the cookie and goes to the end-session endpoint", async () => {
		const environment = await signedIn();
		const response = await signOut(
			request(),
			{ id: environment.id, record: environment.record },
			environment.deps,
		);

		const [revoke] = environment.provider.callsTo("/v1/connect/revoke");
		expect(revoke?.body.get("token")).toBe("refresh-0");
		expect(revoke?.body.get("token_type_hint")).toBe("refresh_token");
		expect(await environment.store.read(environment.id)).toBeNull();

		expect(response.status).toBe(303);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect(response.headers.getSetCookie()).toEqual([
			"__Host-av-session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
		]);
		const location = new URL(response.headers.get("Location") ?? "");
		expect(location.origin + location.pathname).toBe(
			"http://localhost:18081/v1/connect/endsession",
		);
		expect(location.searchParams.get("id_token_hint")).toBe("id-token-0");
		expect(location.searchParams.get("post_logout_redirect_uri")).toBe(
			`${APP_ORIGIN}/`,
		);
	});

	it.each([
		["a network error", () => new TypeError("fetch failed")],
		["a non-2xx answer", () => new Response("{}", { status: 500 })],
	])(
		"destroys the session even when revoking fails with %s",
		async (_name, reply) => {
			vi.spyOn(console, "error").mockImplementation(() => {});
			const environment = await signedIn();
			environment.provider.reply("/v1/connect/revoke", reply());
			const response = await signOut(
				request(),
				{ id: environment.id, record: environment.record },
				environment.deps,
			);
			expect(await environment.store.read(environment.id)).toBeNull();
			expect(response.headers.getSetCookie()[0]).toContain("Max-Age=0");
			expect(response.headers.get("Location")).toContain(
				"/v1/connect/endsession",
			);
		},
	);

	it("still destroys the session and goes home when discovery is unreachable", async () => {
		const environment = await signedIn(setup({ discoveryFails: true }));
		const response = await signOut(
			request(),
			{ id: environment.id, record: environment.record },
			environment.deps,
		);
		expect(await environment.store.read(environment.id)).toBeNull();
		expect(response.headers.get("Location")).toBe("/");
		expect(environment.provider.calls).toHaveLength(0);
	});

	it("only clears the cookie and goes home for a visitor without a session", async () => {
		const environment = setup();
		const response = await signOut(request(), null, environment.deps);
		expect(response.headers.get("Location")).toBe("/");
		expect(response.headers.getSetCookie()[0]).toContain("Max-Age=0");
		expect(environment.provider.calls).toHaveLength(0);
	});
});
