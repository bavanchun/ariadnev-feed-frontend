import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { paraglideMiddleware } from "#/i18n/paraglide/server.js";
import { handleAuthRoute } from "#/server/auth/routes";
import { getAuthDependencies } from "#/server/auth/runtime";
import { getDependencies } from "#/server/dependencies";
import { handleRankingsStreamRequest } from "#/server/live/rankings-stream-runtime";
import { handleRequest } from "#/server/middleware";

// The Durable Object class must be exported from the Worker's entry for the binding to find it.
export { SessionObject } from "#/server/session/session-object";

// Every request runs inside the Paraglide middleware so server rendering sees the locale
// chosen from the cookie, then the Accept-Language header, then the base locale. Inside it
// the request middleware loads the session, applies the CSRF check and adds security headers;
// the sign-in routes under /auth answer before the router sees the request.
export default createServerEntry({
	fetch(request) {
		return paraglideMiddleware(request, () => {
			const dependencies = getDependencies();
			return handleRequest(
				request,
				dependencies,
				async (context) =>
					(await handleAuthRoute(
						request,
						context,
						getAuthDependencies(dependencies),
					)) ??
					(await handleRankingsStreamRequest(request)) ??
					handler.fetch(request, { context }),
			);
		});
	},
});
