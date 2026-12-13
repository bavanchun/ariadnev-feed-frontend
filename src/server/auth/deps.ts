import type { AuthorizationServer } from "oauth4webapi";
import type { ServerEnv } from "#/server/env";
import type { SessionStore, UserSummary } from "#/server/session/types";

/** Everything the sign-in, refresh and sign-out code needs from its surroundings. */
export type AuthDependencies = {
	env: ServerEnv;
	store: SessionStore | null;
	now?: () => number;
	/** The only way these modules reach the network; tests pass a recording function. */
	fetch: typeof fetch;
	/** The identity provider's discovery document, however it is cached. Rejects when unreachable. */
	authorizationServer: () => Promise<AuthorizationServer>;
	/** The signed-in person from the API, or null when the API has none or does not answer. */
	fetchCurrentUser: (accessToken: string) => Promise<UserSummary | null>;
	/** Keeps the request alive after the browser has gone, so a started rotation is always stored. */
	waitUntil: (promise: Promise<unknown>) => void;
};

/** Codes the sign-in page's banner understands. */
export type SignInErrorCode =
	| "access_denied"
	| "expired"
	| "invalid"
	| "unavailable";

export const FALLBACK_RETURN_PATH = "/home";

/** A redirect that no cache may keep; `cookies` are Set-Cookie values. */
export function redirect(
	location: string,
	cookies: string[] = [],
	status: 302 | 303 = 302,
): Response {
	const headers = new Headers({
		Location: location,
		"Cache-Control": "no-store",
	});
	for (const cookie of cookies) headers.append("Set-Cookie", cookie);
	return new Response(null, { status, headers });
}

export function signInFailure(
	code: SignInErrorCode,
	cookies: string[] = [],
): Response {
	return redirect(`/sign-in?error=${code}`, cookies);
}
