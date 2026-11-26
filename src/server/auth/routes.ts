import type { RequestContext } from "#/server/request-context";
import type { AuthDependencies } from "./deps";
import { completeSignIn, startSignIn } from "./sign-in";
import { signOut } from "./sign-out";

function methodNotAllowed(allow: string): Response {
	return new Response(null, {
		status: 405,
		headers: { Allow: allow, "Cache-Control": "no-store" },
	});
}

/**
 * The server-only routes of sign-in: `/auth/github`, `/auth/callback` and `/auth/sign-out`.
 * Null for any other path, which then goes on to the router.
 */
export async function handleAuthRoute(
	request: Request,
	context: RequestContext,
	deps: AuthDependencies,
): Promise<Response | null> {
	const { pathname } = new URL(request.url);
	const method = request.method.toUpperCase();
	switch (pathname) {
		case "/auth/github":
			return method === "GET" || method === "POST"
				? startSignIn(request, deps)
				: methodNotAllowed("GET, POST");
		case "/auth/callback":
			return method === "GET"
				? completeSignIn(request, deps)
				: methodNotAllowed("GET");
		case "/auth/sign-out":
			return method === "POST"
				? signOut(request, context.session, deps)
				: methodNotAllowed("POST");
		default:
			return null;
	}
}
