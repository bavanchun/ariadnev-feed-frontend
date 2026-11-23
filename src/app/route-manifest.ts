import type { IconName } from "#/components/icon/icon-names";

/** Who may open a route. `any` is everyone, `guest-only` is for people who are not signed in. */
export type Access = "any" | "guest-only" | "member" | "admin";
export type LayoutName = "app" | "bare" | "admin";
export type RouteArea =
	| "landing"
	| "auth"
	| "core"
	| "home"
	| "account"
	| "admin"
	| "kit";

/** The shape every manifest entry has; `titleKey` names a message in the common catalogue. */
type RouteShape = {
	id: string;
	/** The product path; `$name` segments are route parameters. */
	path: string;
	layout: LayoutName;
	access: Access;
	titleKey: string;
	icon: IconName;
	area: RouteArea;
	/** True for steps of a flow (check your email, set a password) that no menu or palette lists. */
	flowInternal: boolean;
};

const entry = <const Id extends string, const Key extends string>(
	id: Id,
	path: string,
	layout: LayoutName,
	access: Access,
	titleKey: Key,
	icon: IconName,
	area: RouteArea,
	flowInternal = false,
) => ({
	id,
	path,
	layout,
	access,
	titleKey,
	icon,
	area,
	flowInternal,
});

/**
 * Every product path. Screen work adds route files under their layout group and never edits
 * this list: layouts, guards, titles, the sidebar and the palette all read it.
 */
export const routeManifest = [
	entry(
		"welcome",
		"/",
		"bare",
		"any",
		"common_route_welcome",
		"home",
		"landing",
	),
	entry(
		"sign-in",
		"/sign-in",
		"bare",
		"guest-only",
		"common_route_sign_in",
		"log-in",
		"auth",
	),
	entry(
		"sign-up",
		"/sign-up",
		"bare",
		"guest-only",
		"common_route_sign_up",
		"user",
		"auth",
	),
	entry(
		"check-email",
		"/check-email",
		"bare",
		"any",
		"common_route_check_email",
		"mail",
		"auth",
		true,
	),
	entry(
		"forgot-password",
		"/forgot-password",
		"bare",
		"guest-only",
		"common_route_forgot_password",
		"lock",
		"auth",
		true,
	),
	entry(
		"reset-password",
		"/reset-password",
		"bare",
		"any",
		"common_route_reset_password",
		"lock",
		"auth",
		true,
	),
	entry(
		"onboarding",
		"/onboarding",
		"bare",
		"member",
		"common_route_onboarding",
		"sparkles",
		"auth",
		true,
	),
	entry(
		"home",
		"/home",
		"app",
		"member",
		"common_route_home",
		"layout-dashboard",
		"home",
	),
	entry(
		"rankings",
		"/rankings",
		"app",
		"any",
		"common_route_rankings",
		"trending-up",
		"core",
	),
	entry(
		"repo",
		"/repos/$owner/$name",
		"app",
		"any",
		"common_route_repo",
		"git-branch",
		"core",
	),
	entry(
		"compare",
		"/compare",
		"app",
		"any",
		"common_route_compare",
		"chart",
		"core",
	),
	entry(
		"feed",
		"/feed",
		"app",
		"any",
		"common_route_feed",
		"newspaper",
		"core",
	),
	entry(
		"feed-item",
		"/feed/$itemId",
		"app",
		"any",
		"common_route_feed",
		"newspaper",
		"core",
	),
	entry(
		"digest",
		"/digest",
		"app",
		"any",
		"common_route_digest",
		"book-open",
		"core",
	),
	entry(
		"digest-day",
		"/digest/$date",
		"app",
		"any",
		"common_route_digest_day",
		"book-open",
		"core",
	),
	entry(
		"search",
		"/search",
		"app",
		"any",
		"common_route_search",
		"search",
		"core",
	),
	entry(
		"saved",
		"/saved",
		"app",
		"member",
		"common_route_saved",
		"bookmark",
		"account",
	),
	entry(
		"collections",
		"/collections",
		"app",
		"member",
		"common_route_collections",
		"folder",
		"account",
	),
	entry(
		"collection",
		"/collections/$collectionId",
		"app",
		"member",
		"common_route_collection",
		"folder",
		"account",
	),
	entry(
		"import-stars",
		"/import-stars",
		"app",
		"member",
		"common_route_import_stars",
		"github",
		"account",
	),
	entry(
		"account",
		"/account",
		"app",
		"member",
		"common_route_account",
		"user",
		"account",
	),
	entry(
		"account-prefs",
		"/account/preferences",
		"app",
		"member",
		"common_route_account_prefs",
		"sliders",
		"account",
	),
	entry(
		"account-keys",
		"/account/api-keys",
		"app",
		"member",
		"common_route_account_keys",
		"key",
		"account",
	),
	entry(
		"account-ai",
		"/account/ai",
		"app",
		"member",
		"common_route_account_ai",
		"sparkles",
		"account",
	),
	entry(
		"account-privacy",
		"/account/privacy",
		"app",
		"member",
		"common_route_account_privacy",
		"shield",
		"account",
	),
	entry(
		"notifications",
		"/notifications",
		"app",
		"member",
		"common_route_notifications",
		"bell",
		"account",
	),
	entry(
		"admin",
		"/admin",
		"admin",
		"admin",
		"common_route_admin",
		"shield",
		"admin",
	),
	entry(
		"admin-sources",
		"/admin/sources",
		"admin",
		"admin",
		"common_route_admin_sources",
		"rss",
		"admin",
	),
	entry(
		"admin-moderation",
		"/admin/moderation",
		"admin",
		"admin",
		"common_route_admin_moderation",
		"flag",
		"admin",
	),
	entry(
		"admin-users",
		"/admin/users",
		"admin",
		"admin",
		"common_route_admin_users",
		"users",
		"admin",
	),
	entry(
		"admin-digests",
		"/admin/digests",
		"admin",
		"admin",
		"common_route_admin_digests",
		"calendar",
		"admin",
	),
	entry(
		"admin-ingestion",
		"/admin/ingestion",
		"admin",
		"admin",
		"common_route_admin_ingestion",
		"activity",
		"admin",
	),
	entry(
		"admin-api",
		"/admin/api",
		"admin",
		"admin",
		"common_route_admin_api",
		"zap",
		"admin",
	),
	entry(
		"admin-audit",
		"/admin/audit",
		"admin",
		"admin",
		"common_route_admin_audit",
		"history",
		"admin",
	),
	entry("kit", "/kit", "app", "any", "common_route_kit", "grid", "kit"),
] as const satisfies readonly RouteShape[];

export type RouteEntry = (typeof routeManifest)[number];
export type RouteTitleKey = RouteEntry["titleKey"];

function segments(path: string): string[] {
	return path.split("/").filter(Boolean);
}

/** True when a concrete pathname fits a manifest path, such as `/repos/a/b` for `/repos/$owner/$name`. */
function fits(pattern: string, pathname: string): boolean {
	const want = segments(pattern);
	const have = segments(pathname);
	return (
		want.length === have.length &&
		want.every((part, index) => part.startsWith("$") || part === have[index])
	);
}

/** The manifest entry for a pathname; literal paths win over parameterised ones. */
export function findRoute(pathname: string): RouteEntry | undefined {
	const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
	const fitting = routeManifest.filter((route) => fits(route.path, clean));
	return fitting.find((route) => !route.path.includes("$")) ?? fitting.at(0);
}

export function routeById(id: string): RouteEntry {
	const found = routeManifest.find((route) => route.id === id);
	if (!found) throw new Error(`Unknown route id: ${id}`);
	return found;
}

export type NavItem = {
	id: string;
	route: string;
	/** A message in the common catalogue. */
	label: string;
	icon: IconName;
	member?: boolean;
	/** Where a guest goes instead, with its own icon. */
	guest?: { route: string; icon: IconName };
};

export const primaryNav: readonly NavItem[] = [
	{
		id: "home",
		route: "/home",
		label: "common_nav_home",
		icon: "layout-dashboard",
		guest: { route: "/", icon: "home" },
	},
	{
		id: "rankings",
		route: "/rankings",
		label: "common_nav_rankings",
		icon: "trending-up",
	},
	{ id: "feed", route: "/feed", label: "common_nav_feed", icon: "newspaper" },
	{
		id: "digest",
		route: "/digest",
		label: "common_nav_digest",
		icon: "book-open",
	},
	{
		id: "search",
		route: "/search",
		label: "common_nav_search",
		icon: "search",
	},
	{
		id: "saved",
		route: "/saved",
		label: "common_nav_saved",
		icon: "bookmark",
		member: true,
	},
	{
		id: "collections",
		route: "/collections",
		label: "common_nav_collections",
		icon: "folder",
		member: true,
	},
];

export const adminNav: readonly NavItem[] = [
	{
		id: "admin",
		route: "/admin",
		label: "common_nav_admin_overview",
		icon: "shield",
	},
	{
		id: "admin-sources",
		route: "/admin/sources",
		label: "common_nav_admin_sources",
		icon: "rss",
	},
	{
		id: "admin-moderation",
		route: "/admin/moderation",
		label: "common_nav_admin_moderation",
		icon: "flag",
	},
	{
		id: "admin-users",
		route: "/admin/users",
		label: "common_nav_admin_users",
		icon: "users",
	},
	{
		id: "admin-digests",
		route: "/admin/digests",
		label: "common_nav_admin_digests",
		icon: "calendar",
	},
	{
		id: "admin-ingestion",
		route: "/admin/ingestion",
		label: "common_nav_admin_ingestion",
		icon: "activity",
	},
	{
		id: "admin-api",
		route: "/admin/api",
		label: "common_nav_admin_api",
		icon: "zap",
	},
	{
		id: "admin-audit",
		route: "/admin/audit",
		label: "common_nav_admin_audit",
		icon: "history",
	},
];

export const accountNav: readonly NavItem[] = [
	{
		id: "account",
		route: "/account",
		label: "common_nav_account",
		icon: "user",
	},
	{
		id: "account-prefs",
		route: "/account/preferences",
		label: "common_nav_prefs",
		icon: "sliders",
	},
	{
		id: "account-keys",
		route: "/account/api-keys",
		label: "common_nav_api_keys",
		icon: "key",
	},
	{
		id: "account-ai",
		route: "/account/ai",
		label: "common_nav_ai",
		icon: "sparkles",
	},
	{
		id: "account-privacy",
		route: "/account/privacy",
		label: "common_nav_privacy",
		icon: "shield",
	},
	{
		id: "notifications",
		route: "/notifications",
		label: "common_nav_notifications",
		icon: "bell",
	},
];

export const kitNav: NavItem = {
	id: "kit",
	route: "/kit",
	label: "common_nav_kit",
	icon: "grid",
};

/**
 * The nav item a pathname lights up: the sub-routes of a section keep their section lit
 * (a repository under rankings, a collection under collections), as the prototype does.
 */
export function activeNavId(pathname: string): string {
	const route = findRoute(pathname);
	if (!route) return "";
	if (route.id === "repo") return "rankings";
	if (route.id === "feed-item") return "feed";
	if (route.id === "digest-day") return "digest";
	if (route.id === "collection") return "collections";
	if (route.id === "welcome") return "home";
	return route.id;
}
