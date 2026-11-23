import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { paraglideMiddleware } from "#/i18n/paraglide/server.js";
import { getDependencies } from "#/server/dependencies";
import { handleRequest } from "#/server/middleware";

// The Durable Object class must be exported from the Worker's entry for the binding to find it.
export { SessionObject } from "#/server/session/session-object";

// Every request runs inside the Paraglide middleware so server rendering sees the locale
// chosen from the cookie, then the Accept-Language header, then the base locale. Inside it
// the request middleware loads the session, applies the CSRF check and adds security headers.
export default createServerEntry({
	fetch(request) {
		return paraglideMiddleware(request, () =>
			handleRequest(request, getDependencies(), (context) =>
				handler.fetch(request, { context }),
			),
		);
	},
});
