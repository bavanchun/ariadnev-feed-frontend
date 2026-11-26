import { m } from "#/i18n/paraglide/messages.js";
import { isForbiddenError } from "./access";
import { findRoute } from "./route-manifest";
import { routeTitle } from "./route-titles";

/** A title in the form `<page> · AriadnevFeed`, in the current locale. */
export function titled(page: string): string {
	return m.common_title_suffix({ title: page });
}

/**
 * The document title for what the router resolved: the page's own title for a known path, the
 * landing page's tagline for `/`, and the system screens' titles for a 404, a 403 or an error.
 */
export function documentTitle(match: {
	pathname: string;
	status: string;
	error?: unknown;
	/** True when no route below the root matched the address. */
	unmatched?: boolean;
}): string {
	if (match.unmatched || match.status === "notFound")
		return titled(m.common_sx_nf_title());
	if (match.status === "error") {
		return titled(
			isForbiddenError(match.error)
				? m.common_sx_fb_title()
				: m.common_sx_err_title(),
		);
	}
	const route = findRoute(match.pathname);
	if (!route) return m.common_app_name();
	if (route.id === "welcome") {
		return `${m.common_app_name()} · ${m.common_brand_tagline()}`;
	}
	return titled(routeTitle(route));
}
