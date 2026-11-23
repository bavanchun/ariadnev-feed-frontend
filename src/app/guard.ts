import { redirect } from "@tanstack/react-router";
import { decideRouteAccess, ForbiddenError, type Viewer } from "./access";
import { sendForbiddenStatus } from "./response-status";
import { findRoute } from "./route-manifest";

/** Redirects to a plain path with a query, which may name a route the tree does not hold yet. */
export function redirectTo(href: string): never {
	const url = new URL(href, "https://redirect.invalid");
	throw redirect({
		to: url.pathname as "/",
		search: Object.fromEntries(url.searchParams) as never,
		hash: url.hash ? url.hash.slice(1) : undefined,
	});
}

/**
 * The access check every layout route runs in `beforeLoad`: a member route without a session
 * redirects to sign-in, an admin route for a non-admin throws the 403, and a guest-only route
 * for a member redirects away. An address with no manifest entry passes, and shows the 404.
 */
export function guardRoute({
	viewer,
	location,
}: {
	viewer: Viewer;
	location: { pathname: string; searchStr: string; search: unknown };
}): void {
	const route = findRoute(location.pathname);
	const returnTo = (location.search as Record<string, unknown> | undefined)
		?.return;
	const decision = decideRouteAccess(
		route,
		viewer,
		`${location.pathname}${location.searchStr}`,
		returnTo,
	);
	if (decision.kind === "redirect") redirectTo(decision.href);
	if (decision.kind === "forbidden")
		throw new ForbiddenError(location.pathname);
}

/**
 * `guardRoute` for a layout's `beforeLoad`. On the server a forbidden visitor also gets the 403
 * response status; in the browser the screen alone changes, since no document is answered.
 */
export async function guardRequest(
	args: Parameters<typeof guardRoute>[0],
): Promise<void> {
	try {
		guardRoute(args);
	} catch (error) {
		if (error instanceof ForbiddenError && typeof document === "undefined") {
			await sendForbiddenStatus();
		}
		throw error;
	}
}
