import type { Access, RouteEntry } from "./route-manifest";

/** The part of the session summary the guards read. */
export type Viewer = { roles: readonly string[] } | null;

/** Thrown for a signed-in or signed-out visitor who may not open an admin route. */
export class ForbiddenError extends Error {
	readonly status = 403;
	constructor(readonly path: string) {
		super(`Forbidden: ${path}`);
		this.name = "ForbiddenError";
	}
}

/**
 * True for the 403 error, including after it has crossed from the server to the browser, where
 * the class is lost and only its name and status remain.
 */
export function isForbiddenError(error: unknown): error is ForbiddenError {
	if (error instanceof ForbiddenError) return true;
	const { name, status, message } = (error ?? {}) as {
		name?: unknown;
		status?: unknown;
		message?: unknown;
	};
	return (
		name === "ForbiddenError" ||
		status === 403 ||
		(typeof message === "string" && message.startsWith("Forbidden: "))
	);
}

/** The path a 403 was raised for, from the error or its message. */
export function forbiddenPath(error: unknown): string | undefined {
	const { path, message } = (error ?? {}) as {
		path?: unknown;
		message?: unknown;
	};
	if (typeof path === "string") return path;
	return typeof message === "string"
		? /^Forbidden: (.+)$/.exec(message)?.[1]
		: undefined;
}

const maxReturnLength = 2048;

/**
 * A `return` value that is safe to send the visitor to: a path on this site, starting with a
 * single slash. An absolute URL, a protocol-relative `//host`, a backslash trick or a control
 * character gives null, so a crafted link cannot turn sign-in into an open redirect.
 */
export function safeReturnPath(value: unknown): string | null {
	if (typeof value !== "string") return null;
	if (value.length === 0 || value.length > maxReturnLength) return null;
	if (!value.startsWith("/") || value.startsWith("//")) return null;
	// biome-ignore lint/suspicious/noControlCharactersInRegex: rejecting control characters is the point.
	if (/[\\\u0000-\u001f\u007f]/.test(value)) return null;
	try {
		const base = "https://return.invalid";
		const parsed = new URL(value, base);
		if (parsed.origin !== base) return null;
		return `${parsed.pathname}${parsed.search}${parsed.hash}`;
	} catch {
		return null;
	}
}

/** Where a signed-out visitor goes to sign in and come back. */
export function signInHref(returnTo: string): string {
	return `/sign-in?return=${encodeURIComponent(returnTo)}`;
}

export function isMember(viewer: Viewer): boolean {
	return viewer !== null;
}

export function isAdmin(viewer: Viewer): boolean {
	return viewer?.roles.includes("admin") ?? false;
}

export type AccessDecision =
	| { kind: "allow" }
	| { kind: "redirect"; href: string }
	| { kind: "forbidden" };

/**
 * What to do with a visitor on a route:
 * - a member route without a session goes to sign-in and comes back to where they were;
 * - an admin route for anyone who is not an admin is forbidden;
 * - a guest-only route for a member goes to `return` or the home screen.
 */
export function decideAccess(input: {
	access: Access;
	viewer: Viewer;
	/** The path and query being opened. */
	location: string;
	/** The raw `return` search value, for guest-only routes. */
	returnTo?: unknown;
}): AccessDecision {
	const { access, viewer, location, returnTo } = input;
	if (access === "member" && !isMember(viewer)) {
		return { kind: "redirect", href: signInHref(location) };
	}
	if (access === "admin" && !isAdmin(viewer)) return { kind: "forbidden" };
	if (access === "guest-only" && isMember(viewer)) {
		return { kind: "redirect", href: safeReturnPath(returnTo) ?? "/home" };
	}
	return { kind: "allow" };
}

/** Same as `decideAccess` for a manifest entry; unknown routes are allowed and show the 404. */
export function decideRouteAccess(
	route: RouteEntry | undefined,
	viewer: Viewer,
	location: string,
	returnTo?: unknown,
): AccessDecision {
	if (!route) return { kind: "allow" };
	return decideAccess({ access: route.access, viewer, location, returnTo });
}
