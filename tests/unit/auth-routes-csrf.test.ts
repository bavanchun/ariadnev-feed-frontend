import { describe, expect, it } from "vitest";
import { handleAuthRoute } from "#/server/auth/routes";
import { checkCsrf } from "#/server/csrf";
import { handleRequest } from "#/server/middleware";
import { newSecret, SESSION_COOKIE } from "#/server/session/cookie";
import { APP_ORIGIN, setup } from "./bff-support/fake-provider";

const page = () => new Response("<html></html>");

describe("the sign-in start's CSRF exemption", () => {
	const base = {
		origin: APP_ORIGIN,
		secFetchSite: null,
		headerToken: null,
		expectedOrigin: APP_ORIGIN,
		sessionToken: null,
	};

	it("accepts the exempt path without a token when the origin is the app's", () => {
		expect(checkCsrf({ ...base, tokenExempt: true })).toEqual({ ok: true });
	});

	it("still refuses the exempt path from another origin", () => {
		expect(
			checkCsrf({ ...base, origin: "https://evil.example", tokenExempt: true }),
		).toEqual({ ok: false, reason: "origin" });
	});

	it("still refuses every other path without a token", () => {
		expect(checkCsrf(base)).toEqual({ ok: false, reason: "token" });
	});

	it("accepts the token from a form field when no header carries it", () => {
		expect(checkCsrf({ ...base, formToken: "t", sessionToken: "t" })).toEqual({
			ok: true,
		});
		expect(checkCsrf({ ...base, formToken: "x", sessionToken: "t" })).toEqual({
			ok: false,
			reason: "token",
		});
	});
});

describe("request middleware and the auth routes", () => {
	const post = (path: string, init: RequestInit = {}) =>
		new Request(`${APP_ORIGIN}${path}`, {
			method: "POST",
			...init,
			headers: {
				Origin: APP_ORIGIN,
				...(init.headers as Record<string, string>),
			},
		});

	async function run(request: Request, environment = setup()) {
		const response = await handleRequest(
			request,
			{
				env: environment.deps.env,
				store: environment.store,
				now: environment.clock.now,
			},
			async (context) =>
				(await handleAuthRoute(request, context, environment.deps)) ?? page(),
		);
		return { response, environment };
	}

	it("starts a sign-in from a form post that has no session and no token", async () => {
		const { response } = await run(
			post("/auth/github", {
				body: new URLSearchParams({ return: "/feed" }),
			}),
		);
		expect(response.status).toBe(302);
		expect(response.headers.get("Location")).toContain("/v1/connect/authorize");
	});

	it("refuses a sign-in start from another origin", async () => {
		const { response } = await run(
			post("/auth/github", { headers: { Origin: "https://evil.example" } }),
		);
		expect(response.status).toBe(403);
	});

	it("answers 403 to any other state-changing path without the session's token", async () => {
		const environment = setup();
		const id = newSecret();
		const record = await environment.store.create(id, {
			accessToken: "a",
			accessTokenExpiresAt: environment.clock.now() + 900_000,
			refreshToken: "r",
			idToken: "i",
			user: {
				displayName: "Ada",
				githubLogin: "ada",
				avatarUrl: null,
				roles: [],
			},
		});
		const cookie = { Cookie: `${SESSION_COOKIE}=${id}` };

		const refused = await run(
			post("/auth/sign-out", { headers: cookie }),
			environment,
		);
		expect(refused.response.status).toBe(403);
		expect(await environment.store.read(id)).not.toBeNull();

		const accepted = await run(
			post("/auth/sign-out", {
				headers: { ...cookie, "X-CSRF-Token": record.csrfToken },
			}),
			environment,
		);
		expect(accepted.response.status).toBe(303);
		expect(await environment.store.read(id)).toBeNull();

		const viaForm = await (async () => {
			const again = setup();
			const second = newSecret();
			const created = await again.store.create(second, {
				...record,
				user: record.user,
			});
			return run(
				post("/auth/sign-out", {
					headers: {
						Cookie: `${SESSION_COOKIE}=${second}`,
						"Content-Type": "application/x-www-form-urlencoded",
					},
					body: new URLSearchParams({ _csrf: created.csrfToken }),
				}),
				again,
			);
		})();
		expect(viaForm.response.status).toBe(303);
	});

	it("answers 405 to the wrong method and leaves other paths to the router", async () => {
		const environment = setup();
		const context = { session: null };
		const wrong = await handleAuthRoute(
			new Request(`${APP_ORIGIN}/auth/callback`, { method: "POST" }),
			context,
			environment.deps,
		);
		expect(wrong?.status).toBe(405);
		expect(
			await handleAuthRoute(
				new Request(`${APP_ORIGIN}/auth/other`),
				context,
				environment.deps,
			),
		).toBeNull();
		expect(
			await handleAuthRoute(
				new Request(`${APP_ORIGIN}/feed`),
				context,
				environment.deps,
			),
		).toBeNull();
	});
});
