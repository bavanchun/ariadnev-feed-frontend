import type { AuthorizationServer } from "oauth4webapi";
import type { AuthDependencies } from "#/server/auth/deps";
import { parseEnv } from "#/server/env";
import discovery from "./discovery-document.json" with { type: "json" };
import { manualClock } from "./sqlite-runner";
import { SqliteSessionStore } from "./sqlite-store";

export const ISSUER = "http://localhost:18081/v1/";
export const CLIENT_ID = "ariadnev-feed-web";
export const CLIENT_SECRET = "test-client-secret";
export const APP_ORIGIN = "https://feed.example";
/** The library judges ID token times by the real clock, so the tokens are made with it too. */
export const nowSeconds = () => Math.floor(Date.now() / 1000);
export const server = discovery as AuthorizationServer;

function base64Url(value: string): string {
	return btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** A compact JWT; the library reads an ID token's claims from the token endpoint without checking the signature. */
export function makeIdToken(claims: Record<string, unknown>): string {
	return [
		base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" })),
		base64Url(JSON.stringify(claims)),
		"signature",
	].join(".");
}

export type RecordedCall = {
	url: string;
	method: string;
	headers: Headers;
	body: URLSearchParams;
};

type Reply = Response | Error | ((call: RecordedCall) => Response | Error);

/** A stand-in for the backend: records every request and answers by path. */
export function fakeProvider() {
	const calls: RecordedCall[] = [];
	const replies = new Map<string, Reply>();
	let nonce = "";
	const json = (body: unknown, status = 200) =>
		new Response(JSON.stringify(body), {
			status,
			headers: { "Content-Type": "application/json" },
		});

	function tokens(extra: Record<string, unknown> = {}) {
		const seconds = nowSeconds();
		return {
			token_type: "Bearer",
			access_token: "access-1",
			refresh_token: "refresh-1",
			expires_in: 900,
			scope: "openid profile offline_access api",
			id_token: makeIdToken({
				iss: ISSUER,
				aud: CLIENT_ID,
				sub: "user-1",
				iat: seconds,
				exp: seconds + 900,
				nonce,
				name: "Ada Lovelace",
				preferred_username: "ada",
				picture: "https://avatars.example/ada.png",
			}),
			...extra,
		};
	}

	const fetchImplementation: typeof fetch = async (input, init) => {
		const url =
			typeof input === "string"
				? input
				: input instanceof URL
					? input.href
					: input.url;
		const headers = new Headers(init?.headers);
		const body = new URLSearchParams(
			typeof init?.body === "string"
				? init.body
				: init?.body instanceof URLSearchParams
					? init.body.toString()
					: "",
		);
		const call: RecordedCall = {
			url,
			method: init?.method ?? "GET",
			headers,
			body,
		};
		calls.push(call);
		const path = new URL(url).pathname;
		const custom = replies.get(path);
		const reply = typeof custom === "function" ? custom(call) : custom;
		if (reply instanceof Error) throw reply;
		if (reply) return reply.clone();
		if (path === "/v1/connect/token") return json(tokens());
		if (path === "/v1/connect/revoke")
			return new Response(null, { status: 200 });
		return new Response(null, { status: 404 });
	};

	return {
		calls,
		fetch: fetchImplementation,
		/** The nonce the next ID token carries. */
		setNonce(value: string) {
			nonce = value;
		},
		reply(path: string, reply: Reply) {
			replies.set(path, reply);
		},
		tokens,
		json,
		callsTo: (path: string) =>
			calls.filter((call) => new URL(call.url).pathname === path),
	};
}

export function setup(
	options: {
		env?: Parameters<typeof parseEnv>[0];
		fetchCurrentUser?: AuthDependencies["fetchCurrentUser"];
		discoveryFails?: boolean;
	} = {},
) {
	const clock = manualClock();
	const store = new SqliteSessionStore(clock.now);
	const provider = fakeProvider();
	const waited: Promise<unknown>[] = [];
	const deps: AuthDependencies = {
		env: parseEnv({
			API_BASE_URL: "http://localhost:18081",
			PUBLIC_ORIGIN: APP_ORIGIN,
			OIDC_ISSUER: ISSUER,
			OIDC_CLIENT_ID: CLIENT_ID,
			OIDC_CLIENT_SECRET: CLIENT_SECRET,
			...options.env,
		}),
		store,
		now: clock.now,
		fetch: provider.fetch,
		authorizationServer: options.discoveryFails
			? () => Promise.reject(new TypeError("fetch failed"))
			: () => Promise.resolve(server),
		fetchCurrentUser:
			options.fetchCurrentUser ??
			(async () => ({
				displayName: "Ada",
				githubLogin: "ada",
				avatarUrl: "https://avatars.example/ada.png",
				roles: [],
			})),
		waitUntil: (promise) => {
			waited.push(promise);
		},
	};
	return { clock, store, provider, deps, waited };
}

/** The values a sign-in start put in its redirect and cookie. */
export function readStart(response: Response) {
	const location = new URL(response.headers.get("Location") ?? "");
	const cookie = response.headers.getSetCookie()[0] ?? "";
	const value = cookie.split(";")[0]?.split("=")[1] ?? "";
	return {
		location,
		cookie,
		cookieHeader: `__Host-av-auth=${value}`,
		state: location.searchParams.get("state") ?? "",
		nonce: location.searchParams.get("nonce") ?? "",
		challenge: location.searchParams.get("code_challenge") ?? "",
	};
}
