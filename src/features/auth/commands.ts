import type { Command } from "#/features/palette/command";
import { m } from "#/i18n/paraglide/messages.js";

// The palette already has "Sign in". This area adds the sign-up page for guests.
export const commands: readonly Command[] = [
	{
		id: "sign-up",
		label: m.auth_cmd_sign_up,
		keywords: m.auth_cmd_sign_up_keywords,
		icon: "user",
		access: "guest-only",
		group: "commands",
		run: ({ navigate }) => navigate("/sign-up"),
	},
];
