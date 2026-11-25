import type { IconName } from "#/components/icon/icon-names";

/** The eight admin screens, in the order of the design's route table. */
export const adminScreens = [
	"overview",
	"sources",
	"moderation",
	"digests",
	"users",
	"ingestion",
	"api",
	"audit",
] as const;

export type AdminScreenId = (typeof adminScreens)[number];

/** The manifest route each screen lives at. */
export const adminRouteIds = {
	overview: "admin",
	sources: "admin-sources",
	moderation: "admin-moderation",
	digests: "admin-digests",
	users: "admin-users",
	ingestion: "admin-ingestion",
	api: "admin-api",
	audit: "admin-audit",
} as const satisfies Record<AdminScreenId, string>;

/** The path and icon of each screen, as the palette lists it. */
export const adminPages = [
	{ screen: "overview", path: "/admin", icon: "shield" },
	{ screen: "sources", path: "/admin/sources", icon: "rss" },
	{ screen: "moderation", path: "/admin/moderation", icon: "flag" },
	{ screen: "digests", path: "/admin/digests", icon: "calendar" },
	{ screen: "users", path: "/admin/users", icon: "users" },
	{ screen: "ingestion", path: "/admin/ingestion", icon: "activity" },
	{ screen: "api", path: "/admin/api", icon: "zap" },
	{ screen: "audit", path: "/admin/audit", icon: "history" },
] as const satisfies readonly {
	screen: AdminScreenId;
	path: string;
	icon: IconName;
}[];

/** Every admin response is private to the signed-in admin, so no cache may keep a copy. */
export const adminHeaders = () => ({ "Cache-Control": "private, no-store" });
