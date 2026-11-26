import { calculatePKCECodeChallenge } from "oauth4webapi";
import { describe, expect, it, vi } from "vitest";
import { completeSignIn, startSignIn } from "#/server/auth/sign-in";
import {
	APP_ORIGIN,
	CLIENT_ID,
	CLIENT_SECRET,
	makeIdToken,
	nowSeconds,
	readStart,
	setup,
} from "./bff-support/fake-provider";

const startRequest = (returnPath?: string, method: "GET" | "POST" = "POST") => {
	if (method === "GET") {
		const url = new URL(`${APP_ORIGIN}/auth/github`);
		if (returnPath) url.searchParams.set("return", returnPath);
		return new Request(url);
	}
	const body = new URLSearchParams(returnPath ? { return: returnPath } : {});
	return new Request(`${APP_ORIGIN}/auth/github`, { method: "POST", body });
};

function callbackRequest(
	cookieHeader: string,
	parameters: Record<string, string>,
) {
	const url = new URL(`${APP_ORIGIN}/auth/callback`);
	for (const [key, value] of Object.entries(parameters))
		url.searchParams.set(key, value);
	return new Request(url, { headers: { Cookie: cookieHeader } });
}

async function startThenCallback(
	environment = setup(),
	{ returnPath }: { returnPath?: string } = {},
) {
	const start = readStart(
		await startSignIn(startRequest(returnPath), environment.deps),
	);
	environment.provider.setNonce(start.nonce);
	return { ...environment, start };
}

describe("sign-in start", () => {
	it("redirects to the authorize endpoint with PKCE, state, nonce and the scopes", async () => {
		const { deps } = setup();
		const response = await startSignIn(startRequest("/feed"), deps);
		const start = readStart(response);
		expect(response.status).toBe(302);
		expect(start.location.origin + start.location.pathname).toBe(
			"http://localhost:18081/v1/connect/authorize",
		);
		const query = start.location.searchParams;
		expect(query.get("client_id")).toBe(CLIENT_ID);
		expect(query.get("redirect_uri")).toBe(`${APP_ORIGIN}/auth/callback`);
		expect(query.get("response_type")).toBe("code");
		expect(query.get("response_mode")).toBe("query");
		expect(query.get("scope")).toBe("openid profile offline_access api");
		expect(query.get("code_challenge_method")).toBe("S256");
		expect(start.state.length).toBeGreaterThan(20);
		expect(start.nonce.length).toBeGreaterThan(20);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
	});

	it("gives the browser only a transaction id, in a __Host- cookie with the required attributes", async () => {
		const { deps } = setup();
		const response = await startSignIn(startRequest("/feed"), deps);
		const { cookie, location } = readStart(response);
		expect(cookie).toMatch(
			/^__Host-av-auth=[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=600$/,
		);
		expect(cookie).not.toMatch(/Domain/i);
		// Neither the PKCE verifier nor the client secret is in anything the browser receives.
		const everything = `${location.href} ${cookie}`;
		expect(everything).not.toContain(CLIENT_SECRET);
		expect(location.searchParams.has("code_verifier")).toBe(false);
	});

	it("takes the return path from a GET query as well as a form field", async () => {
		const environment = setup();
		const started = readStart(
			await startSignIn(startRequest("/rankings", "GET"), environment.deps),
		);
		environment.provider.setNonce(started.nonce);
		const done = await completeSignIn(
			callbackRequest(started.cookieHeader, {
				code: "c",
				state: started.state,
			}),
			environment.deps,
		);
		expect(done.headers.get("Location")).toBe("/rankings");
	});

	it.each([
		"https://evil.example",
		"//evil.example/x",
		"/\\evil.example",
		"javascript:alert(1)",
		"feed",
	])(
		"never returns to %s: a callback after it lands on /home",
		async (value) => {
			const environment = await startThenCallback(setup(), {
				returnPath: value,
			});
			const done = await completeSignIn(
				callbackRequest(environment.start.cookieHeader, {
					code: "c",
					state: environment.start.state,
				}),
				environment.deps,
			);
			expect(done.headers.get("Location")).toBe("/home");
		},
	);

	it("answers unavailable, with no cookie, when sign-in is not configured", async () => {
		const { deps } = setup({ env: { OIDC_CLIENT_SECRET: "" } });
		const response = await startSignIn(startRequest(), deps);
		expect(response.headers.get("Location")).toBe("/sign-in?error=unavailable");
		expect(response.headers.getSetCookie()).toEqual([]);
	});

	it("answers unavailable when the discovery document cannot be read", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const { deps } = setup({ discoveryFails: true });
		const response = await startSignIn(startRequest(), deps);
		expect(response.headers.get("Location")).toBe("/sign-in?error=unavailable");
		expect(response.headers.getSetCookie()).toEqual([]);
	});
});

describe("sign-in callback", () => {
	it("redeems the code with the verifier and the client secret, and creates a session", async () => {
		const environment = await startThenCallback(setup(), {
			returnPath: "/feed",
		});
		const { deps, provider, store, start } = environment;
		const response = await completeSignIn(
			callbackRequest(start.cookieHeader, {
				code: "the-code",
				state: start.state,
			}),
			deps,
		);

		expect(response.status).toBe(302);
		expect(response.headers.get("Location")).toBe("/feed");
		expect(response.headers.get("Cache-Control")).toBe("no-store");

		const [token] = provider.callsTo("/v1/connect/token");
		// The library form-encodes both parts before the base64 step, as the standard asks.
		const basic = (token?.headers.get("Authorization") ?? "").replace(
			"Basic ",
			"",
		);
		expect(atob(basic).split(":").map(decodeURIComponent)).toEqual([
			CLIENT_ID,
			CLIENT_SECRET,
		]);
		expect(token?.body.get("grant_type")).toBe("authorization_code");
		expect(token?.body.get("code")).toBe("the-code");
		expect(token?.body.get("redirect_uri")).toBe(`${APP_ORIGIN}/auth/callback`);
		const verifier = token?.body.get("code_verifier") ?? "";
		expect(await calculatePKCECodeChallenge(verifier)).toBe(start.challenge);

		const cookies = response.headers.getSetCookie();
		const session = cookies.find((cookie) =>
			cookie.startsWith("__Host-av-session="),
		);
		expect(session).toMatch(
			/^__Host-av-session=[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=\d+$/,
		);
		expect(session).not.toMatch(/Domain/i);
		expect(cookies).toContain(
			"__Host-av-auth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
		);

		const id = session?.split(";")[0]?.split("=")[1] ?? "";
		const record = await store.read(id);
		expect(record?.accessToken).toBe("access-1");
		expect(record?.refreshToken).toBe("refresh-1");
		expect(record?.user.githubLogin).toBe("ada");
	});

	it("falls back to the ID token's claims when the API has no current user", async () => {
		const environment = await startThenCallback(
			setup({ fetchCurrentUser: async () => null }),
		);
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
			}),
			environment.deps,
		);
		const id =
			response.headers.getSetCookie()[0]?.split(";")[0]?.split("=")[1] ?? "";
		const record = await environment.store.read(id);
		expect(record?.user).toEqual({
			displayName: "Ada Lovelace",
			githubLogin: "ada",
			avatarUrl: "https://avatars.example/ada.png",
			roles: [],
		});
	});

	it("refuses to sign in a person the API and the ID token both fail to name", async () => {
		const environment = await startThenCallback(
			setup({ fetchCurrentUser: async () => null }),
		);
		const seconds = nowSeconds();
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(
				environment.provider.tokens({
					id_token: makeIdToken({
						iss: "http://localhost:18081/v1/",
						aud: CLIENT_ID,
						sub: "u",
						iat: seconds,
						exp: seconds + 900,
						nonce: environment.start.nonce,
					}),
				}),
			),
		);
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
			}),
			environment.deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=invalid");
		expect(
			response.headers
				.getSetCookie()
				.some(
					(c) => c.startsWith("__Host-av-session=") && !c.includes("Max-Age=0"),
				),
		).toBe(false);
	});

	it("lands on the expired error the second time the same address is opened, with no new session", async () => {
		const environment = await startThenCallback();
		const request = () =>
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
			});
		const first = await completeSignIn(request(), environment.deps);
		expect(first.headers.get("Location")).toBe("/home");

		const second = await completeSignIn(request(), environment.deps);
		expect(second.headers.get("Location")).toBe("/sign-in?error=expired");
		expect(second.headers.getSetCookie().join("\n")).not.toMatch(
			/__Host-av-session=[A-Za-z0-9_-]{43}/,
		);
		expect(environment.provider.callsTo("/v1/connect/token")).toHaveLength(1);
	});

	it("is expired without a transaction cookie, and clears the cookie", async () => {
		const { deps } = setup();
		const response = await completeSignIn(
			new Request(`${APP_ORIGIN}/auth/callback?code=c&state=s`),
			deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=expired");
		expect(response.headers.getSetCookie()[0]).toContain("Max-Age=0");
	});

	it("is expired once the transaction is older than 10 minutes", async () => {
		const environment = await startThenCallback();
		environment.clock.advance(10 * 60_000);
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
			}),
			environment.deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=expired");
	});

	it("rejects a state that is not the transaction's, without asking the token endpoint", async () => {
		const environment = await startThenCallback();
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: "forged",
			}),
			environment.deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=invalid");
		expect(environment.provider.callsTo("/v1/connect/token")).toHaveLength(0);
	});

	it("rejects an iss parameter that is not the issuer", async () => {
		const environment = await startThenCallback();
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
				iss: "https://evil.example/",
			}),
			environment.deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=invalid");
		expect(environment.provider.callsTo("/v1/connect/token")).toHaveLength(0);
	});

	it("maps a denied sign-in to its code and never echoes the provider's text", async () => {
		const environment = await startThenCallback();
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				error: "access_denied",
				error_description: "<script>alert(1)</script>",
				state: environment.start.state,
			}),
			environment.deps,
		);
		const location = response.headers.get("Location") ?? "";
		expect(location).toBe("/sign-in?error=access_denied");
		expect(location).not.toContain("script");
	});

	it("rejects an ID token whose nonce is not the transaction's", async () => {
		const environment = await startThenCallback();
		environment.provider.setNonce("another-nonce");
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
			}),
			environment.deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=invalid");
	});

	it("rejects an ID token from another issuer or for another client", async () => {
		for (const claims of [
			{ iss: "https://evil.example/" },
			{ aud: "someone-else" },
		]) {
			const environment = await startThenCallback();
			const seconds = nowSeconds();
			environment.provider.reply(
				"/v1/connect/token",
				environment.provider.json(
					environment.provider.tokens({
						id_token: makeIdToken({
							iss: "http://localhost:18081/v1/",
							aud: CLIENT_ID,
							sub: "u",
							iat: seconds,
							exp: seconds + 900,
							nonce: environment.start.nonce,
							preferred_username: "ada",
							...claims,
						}),
					}),
				),
			);
			const response = await completeSignIn(
				callbackRequest(environment.start.cookieHeader, {
					code: "c",
					state: environment.start.state,
				}),
				environment.deps,
			);
			expect(response.headers.get("Location")).toBe("/sign-in?error=invalid");
		}
	});

	it("rejects an expired ID token", async () => {
		const environment = await startThenCallback();
		const seconds = nowSeconds();
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(
				environment.provider.tokens({
					id_token: makeIdToken({
						iss: "http://localhost:18081/v1/",
						aud: CLIENT_ID,
						sub: "u",
						iat: seconds - 4000,
						exp: seconds - 3000,
						nonce: environment.start.nonce,
						preferred_username: "ada",
					}),
				}),
			),
		);
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
			}),
			environment.deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=invalid");
	});

	it("answers invalid when the token endpoint refuses the code, without echoing its words", async () => {
		const environment = await startThenCallback();
		environment.provider.reply(
			"/v1/connect/token",
			environment.provider.json(
				{ error: "invalid_grant", error_description: "<b>secret detail</b>" },
				400,
			),
		);
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
			}),
			environment.deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=invalid");
	});

	it("answers unavailable when the token endpoint cannot be reached", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const environment = await startThenCallback();
		environment.provider.reply(
			"/v1/connect/token",
			new TypeError("fetch failed"),
		);
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "c",
				state: environment.start.state,
			}),
			environment.deps,
		);
		expect(response.headers.get("Location")).toBe("/sign-in?error=unavailable");
	});
});

describe("tokens stay on the server", () => {
	it("puts no token, code, verifier or secret in any header of a successful sign-in", async () => {
		const environment = await startThenCallback();
		const response = await completeSignIn(
			callbackRequest(environment.start.cookieHeader, {
				code: "the-code",
				state: environment.start.state,
			}),
			environment.deps,
		);
		const idToken = environment.provider.tokens().id_token;
		const headers = JSON.stringify([...response.headers.entries()]);
		for (const secret of [
			"access-1",
			"refresh-1",
			idToken,
			CLIENT_SECRET,
			"the-code",
		])
			expect(headers).not.toContain(secret);
		expect(await response.text()).toBe("");
	});

	it("writes no token, code or secret to the log when a sign-in fails", async () => {
		const logged: unknown[][] = [];
		const record = (...args: unknown[]) => void logged.push(args);
		vi.spyOn(console, "error").mockImplementation(record);
		vi.spyOn(console, "warn").mockImplementation(record);
		for (const reply of [
			new TypeError("fetch failed refresh-1 access-1"),
			environmentReply(),
		]) {
			const environment = await startThenCallback();
			environment.provider.reply("/v1/connect/token", reply);
			await completeSignIn(
				callbackRequest(environment.start.cookieHeader, {
					code: "the-code",
					state: environment.start.state,
				}),
				environment.deps,
			);
		}
		const text = JSON.stringify(logged);
		for (const secret of ["access-1", "the-code", CLIENT_SECRET])
			expect(text).not.toContain(secret);
	});
});

function environmentReply() {
	return new Response(
		JSON.stringify({
			error: "invalid_grant",
			error_description: "the-code access-1",
		}),
		{
			status: 400,
			headers: { "Content-Type": "application/json" },
		},
	);
}
