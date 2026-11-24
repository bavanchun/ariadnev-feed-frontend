import type { Command } from "#/features/palette/command";
import { m } from "#/i18n/paraglide/messages.js";
import { type AdminScreenId, adminPages } from "./admin-screens";

const names: Record<
	AdminScreenId,
	{ label: () => string; keywords: () => string }
> = {
	overview: {
		label: m.admin_cmd_overview,
		keywords: m.admin_cmd_overview_keywords,
	},
	sources: {
		label: m.admin_cmd_sources,
		keywords: m.admin_cmd_sources_keywords,
	},
	moderation: {
		label: m.admin_cmd_moderation,
		keywords: m.admin_cmd_moderation_keywords,
	},
	digests: {
		label: m.admin_cmd_digests,
		keywords: m.admin_cmd_digests_keywords,
	},
	users: { label: m.admin_cmd_users, keywords: m.admin_cmd_users_keywords },
	ingestion: {
		label: m.admin_cmd_ingestion,
		keywords: m.admin_cmd_ingestion_keywords,
	},
	api: { label: m.admin_cmd_api, keywords: m.admin_cmd_api_keywords },
	audit: { label: m.admin_cmd_audit, keywords: m.admin_cmd_audit_keywords },
};

/** The admin pages with the longer names and search words of the design; only admins see them. */
export const commands: readonly Command[] = adminPages.map((page) => ({
	id: `admin-${page.screen}`,
	...names[page.screen],
	icon: page.icon,
	access: "admin",
	group: "pages",
	run: ({ navigate }) => navigate(page.path),
}));
