import type { Command } from "#/features/palette/command";
import { m } from "#/i18n/paraglide/messages.js";

// "Reduce motion" is already in the palette. Resetting the dashboard layout is destructive, so
// the command opens the preferences screen at the button, where it asks and offers Undo.
export const commands: readonly Command[] = [
	{
		id: "reset-home-layout",
		label: m.account_cmd_reset_layout,
		keywords: m.account_cmd_reset_layout_keywords,
		icon: "layout-dashboard",
		access: "member",
		group: "pages",
		run: ({ navigate }) =>
			navigate("/account/preferences#acc-pref-layout-button"),
	},
];
