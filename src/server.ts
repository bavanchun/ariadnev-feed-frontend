import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { paraglideMiddleware } from "#/i18n/paraglide/server.js";

// Every request runs inside the Paraglide middleware so server rendering sees the locale
// chosen from the cookie, then the Accept-Language header, then the base locale.
export default createServerEntry({
	fetch(request) {
		return paraglideMiddleware(request, () => handler.fetch(request));
	},
});
