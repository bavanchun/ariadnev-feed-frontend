import { CSRF_FORM_FIELD } from "#/lib/csrf-form";

/** Header that carries the session's CSRF token on every state-changing request. */
export const CSRF_HEADER = "x-csrf-token";
export { CSRF_FORM_FIELD };
/**
 * The one state-changing path that needs no token: sign-in starts before any session, and so
 * any token, exists. The origin check still applies to it.
 */
export const TOKEN_EXEMPT_PATH = "/auth/github";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function isStateChanging(method: string): boolean {
	return !SAFE_METHODS.has(method.toUpperCase());
}

export type CsrfInput = {
	origin: string | null;
	secFetchSite: string | null;
	headerToken: string | null;
	/** The token from a form post's hidden field; used when no header carries one. */
	formToken?: string | null;
	/** True for the path that needs no token (`TOKEN_EXEMPT_PATH`). */
	tokenExempt?: boolean;
	/** The origin the app is served from. */
	expectedOrigin: string;
	/** The token of the session that sent the request; null for a visitor without a session. */
	sessionToken: string | null;
};

export type CsrfVerdict =
	| { ok: true }
	| { ok: false; reason: "origin" | "token" };

function sameSecret(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	let difference = 0;
	for (let index = 0; index < a.length; index += 1) {
		difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
	}
	return difference === 0;
}

/**
 * The request must come from the app's own origin (`Origin`, or `Sec-Fetch-Site: same-origin`
 * when the browser sends no `Origin`) and carry the token of the session it belongs to. A
 * visitor without a session has no token, so nothing state-changing is accepted from them,
 * except the sign-in start (`tokenExempt`).
 */
export function checkCsrf(input: CsrfInput): CsrfVerdict {
	const originOk = input.origin
		? input.origin === input.expectedOrigin
		: input.secFetchSite === "same-origin";
	if (!originOk) return { ok: false, reason: "origin" };
	if (input.tokenExempt) return { ok: true };
	const token = input.headerToken ?? input.formToken ?? null;
	if (!input.sessionToken || !token) return { ok: false, reason: "token" };
	return sameSecret(token, input.sessionToken)
		? { ok: true }
		: { ok: false, reason: "token" };
}
