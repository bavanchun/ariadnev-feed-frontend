/**
 * What the service worker may keep. These rules are plain functions of a URL, a request or a
 * response, so a unit test can prove them without a worker. The worker handles two things only,
 * the precached build files and page navigations; a call to the server's data functions or to the
 * API is never routed through it, so it never reaches a cache.
 */

/** The header the server sets on a page it rendered for a visitor without a session. */
export const CACHEABLE_HEADER = "X-AV-Cacheable";
export const CACHEABLE_VALUE = "public";

/** Where a navigation that failed is sent, and the cache the worker keeps that page in. */
export const OFFLINE_PATH = "/offline";
export const OFFLINE_CACHE = "av-offline";
export const DIGEST_CACHE = "digest-pages";

export const DIGEST_MAX_ENTRIES = 14;
export const DIGEST_MAX_AGE_SECONDS = 14 * 24 * 60 * 60;
/**
 * How long a digest page waits for the network before the saved copy is shown. Only the digest
 * route has it: a slow answer there is replaced by a real earlier digest, so nothing is lost. A
 * live page has no such limit, because waiting is always better than a wrong "offline".
 */
export const NAVIGATION_TIMEOUT_SECONDS = 3;

// Paths whose responses belong to one visitor or to the server's internals. Nothing under them
// is stored, whatever its headers say.
const privatePrefixes = [
	"/auth",
	"/admin",
	"/account",
	"/api",
	"/_serverFn",
] as const;

function under(pathname: string, prefix: string): boolean {
	return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

// Routes the server alone answers: sign-in and everything behind it. A navigation to one of
// them never goes through the worker, so it is never slowed, answered with the offline page or
// cut off after the server has already acted (the sign-in callback uses its code once and sets the
// session cookie on the answer the browser has to receive).
const serverOnlyPrefixes = ["/sign-in", "/auth", "/_serverFn"] as const;

export function isServerOnlyPath(pathname: string): boolean {
	return serverOnlyPrefixes.some((prefix) => under(pathname, prefix));
}

export function isPrivatePath(pathname: string): boolean {
	return privatePrefixes.some((prefix) => under(pathname, prefix));
}

/** A public digest page: `/digest/<something>`. The index page `/digest` is not stored. */
export function isDigestPage(pathname: string): boolean {
	return pathname.startsWith("/digest/") && pathname.length > "/digest/".length;
}

export function isOfflinePage(pathname: string): boolean {
	return pathname === OFFLINE_PATH;
}

/**
 * Whether a response to a page request may enter the digest cache: the request is a plain GET to
 * a digest page, and the server marked the response public. A response that asks not to be
 * stored (`private` or `no-store`), that sets a cookie, or that came from a redirect is refused
 * even when the public header is also present.
 */
export function mayStoreDigestPage(
	request: Pick<Request, "method" | "url">,
	response: Pick<Response, "status" | "headers" | "redirected" | "type">,
): boolean {
	const { pathname } = new URL(request.url);
	if (request.method !== "GET" || !isDigestPage(pathname)) return false;
	if (isPrivatePath(pathname)) return false;
	if (response.status !== 200 || response.redirected) return false;
	if (response.type === "opaque" || response.type === "opaqueredirect") {
		return false;
	}
	if (response.headers.get(CACHEABLE_HEADER) !== CACHEABLE_VALUE) return false;
	if (response.headers.has("Set-Cookie")) return false;
	const control = (response.headers.get("Cache-Control") ?? "").toLowerCase();
	if (/\b(private|no-store)\b/.test(control)) return false;
	return true;
}

/** The address a failed navigation is sent to; `to` lets Retry come back to the page. */
export function offlineLocation(url: URL): string {
	const target = `${url.pathname}${url.search}`;
	return `${OFFLINE_PATH}?to=${encodeURIComponent(target)}`;
}

/** The same-origin path Retry returns to, or null when the value is not a safe local path. */
export function retryTarget(value: string | null | undefined): string | null {
	if (!value?.startsWith("/") || value.startsWith("//")) return null;
	if (value.includes("\\")) return null;
	const { pathname } = new URL(value, "https://local.invalid");
	return isOfflinePage(pathname) ? null : value;
}
