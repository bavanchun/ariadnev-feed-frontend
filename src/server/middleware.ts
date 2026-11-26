import "@tanstack/react-start/server-only";
import {
	CSRF_FORM_FIELD,
	CSRF_HEADER,
	checkCsrf,
	isStateChanging,
	TOKEN_EXEMPT_PATH,
} from "./csrf";
import type { ServerEnv } from "./env";
import type { RequestContext, RequestSession } from "./request-context";
import { withSecurityHeaders } from "./security-headers";
import { readSessionId, serializeClearedSessionCookie } from "./session/cookie";
import { shouldTouch } from "./session/rules";
import type { SessionStore } from "./session/types";

export type Dependencies = {
	env: ServerEnv;
	store: SessionStore | null;
	now?: () => number;
};

/** The token a form post carries in its hidden field, or null. The request itself stays unread. */
async function readFormToken(request: Request): Promise<string | null> {
	const type = request.headers.get("Content-Type") ?? "";
	if (
		!type.includes("application/x-www-form-urlencoded") &&
		!type.includes("multipart/form-data")
	)
		return null;
	try {
		const value = (await request.clone().formData()).get(CSRF_FORM_FIELD);
		return typeof value === "string" ? value : null;
	} catch {
		return null;
	}
}

function problem(status: number, title: string, detail: string): Response {
	return new Response(
		JSON.stringify({ type: "about:blank", title, status, detail }),
		{
			status,
			headers: { "Content-Type": "application/problem+json" },
		},
	);
}

/** Loads the session named by the cookie, and keeps it alive when it is in use. */
export async function loadSession(
	request: Request,
	{ store, now = Date.now }: Pick<Dependencies, "store" | "now">,
): Promise<{ session: RequestSession; staleCookie: boolean }> {
	const id = readSessionId(request.headers.get("Cookie"));
	if (!id || !store) return { session: null, staleCookie: false };
	try {
		const record = await store.read(id);
		if (!record) return { session: null, staleCookie: true };
		if (shouldTouch(record, now())) await store.touch(id);
		return { session: { id, record }, staleCookie: false };
	} catch (error) {
		// An unreachable store is treated as "no session": the visitor sees the signed-out page
		// rather than an error, and nothing is shown that was not already public.
		console.error("session store unavailable", error);
		return { session: null, staleCookie: false };
	}
}

/**
 * Runs around every request: loads the session, refuses a state-changing request that fails the
 * CSRF check, and adds the security headers to whatever comes back.
 */
export async function handleRequest(
	request: Request,
	dependencies: Dependencies,
	next: (context: RequestContext) => Response | Promise<Response>,
): Promise<Response> {
	const { session, staleCookie } = await loadSession(request, dependencies);

	if (isStateChanging(request.method)) {
		const url = new URL(request.url);
		const headerToken = request.headers.get(CSRF_HEADER);
		const tokenExempt = url.pathname === TOKEN_EXEMPT_PATH;
		const verdict = checkCsrf({
			origin: request.headers.get("Origin"),
			secFetchSite: request.headers.get("Sec-Fetch-Site"),
			headerToken,
			formToken:
				headerToken || tokenExempt ? null : await readFormToken(request),
			tokenExempt,
			expectedOrigin: dependencies.env.publicOrigin ?? url.origin,
			sessionToken: session?.record.csrfToken ?? null,
		});
		if (!verdict.ok) {
			return withSecurityHeaders(
				problem(
					403,
					"Forbidden",
					`The request was refused: ${verdict.reason} check failed.`,
				),
				session !== null,
			);
		}
	}

	const response = withSecurityHeaders(
		await next({ session }),
		session !== null,
	);
	if (staleCookie)
		response.headers.append("Set-Cookie", serializeClearedSessionCookie());
	return response;
}
