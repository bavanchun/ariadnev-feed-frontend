import { m } from "#/i18n/paraglide/messages.js";
import type { NavItem, RouteEntry, RouteTitleKey } from "./route-manifest";

// Every message a manifest entry can name, so a missing title fails the type check and the
// message functions stay individually tree-shakeable.
const routeTitles: Record<RouteTitleKey, () => string> = {
	common_route_account: m.common_route_account,
	common_route_account_ai: m.common_route_account_ai,
	common_route_account_keys: m.common_route_account_keys,
	common_route_account_prefs: m.common_route_account_prefs,
	common_route_account_privacy: m.common_route_account_privacy,
	common_route_admin: m.common_route_admin,
	common_route_admin_api: m.common_route_admin_api,
	common_route_admin_audit: m.common_route_admin_audit,
	common_route_admin_digests: m.common_route_admin_digests,
	common_route_admin_ingestion: m.common_route_admin_ingestion,
	common_route_admin_moderation: m.common_route_admin_moderation,
	common_route_admin_sources: m.common_route_admin_sources,
	common_route_admin_users: m.common_route_admin_users,
	common_route_check_email: m.common_route_check_email,
	common_route_collection: m.common_route_collection,
	common_route_collections: m.common_route_collections,
	common_route_compare: m.common_route_compare,
	common_route_digest: m.common_route_digest,
	common_route_digest_day: m.common_route_digest_day,
	common_route_feed: m.common_route_feed,
	common_route_forgot_password: m.common_route_forgot_password,
	common_route_home: m.common_route_home,
	common_route_import_stars: m.common_route_import_stars,
	common_route_kit: m.common_route_kit,
	common_route_notifications: m.common_route_notifications,
	common_route_onboarding: m.common_route_onboarding,
	common_route_rankings: m.common_route_rankings,
	common_route_repo: m.common_route_repo,
	common_route_reset_password: m.common_route_reset_password,
	common_route_saved: m.common_route_saved,
	common_route_search: m.common_route_search,
	common_route_sign_in: m.common_route_sign_in,
	common_route_sign_up: m.common_route_sign_up,
	common_route_welcome: m.common_route_welcome,
};

export function routeTitle(route: Pick<RouteEntry, "titleKey">): string {
	return routeTitles[route.titleKey]();
}

const navLabels: Record<string, () => string> = {
	common_nav_account: m.common_nav_account,
	common_nav_admin_api: m.common_nav_admin_api,
	common_nav_admin_audit: m.common_nav_admin_audit,
	common_nav_admin_digests: m.common_nav_admin_digests,
	common_nav_admin_ingestion: m.common_nav_admin_ingestion,
	common_nav_admin_moderation: m.common_nav_admin_moderation,
	common_nav_admin_overview: m.common_nav_admin_overview,
	common_nav_admin_sources: m.common_nav_admin_sources,
	common_nav_admin_users: m.common_nav_admin_users,
	common_nav_ai: m.common_nav_ai,
	common_nav_api_keys: m.common_nav_api_keys,
	common_nav_collections: m.common_nav_collections,
	common_nav_digest: m.common_nav_digest,
	common_nav_feed: m.common_nav_feed,
	common_nav_home: m.common_nav_home,
	common_nav_kit: m.common_nav_kit,
	common_nav_notifications: m.common_nav_notifications,
	common_nav_prefs: m.common_nav_prefs,
	common_nav_privacy: m.common_nav_privacy,
	common_nav_rankings: m.common_nav_rankings,
	common_nav_saved: m.common_nav_saved,
	common_nav_search: m.common_nav_search,
};

export function navLabel(item: Pick<NavItem, "label">): string {
	const label = navLabels[item.label];
	if (!label) throw new Error(`Unknown nav label: ${item.label}`);
	return label();
}
