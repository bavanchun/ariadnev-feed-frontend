import { m } from "#/i18n/paraglide/messages.js";
import { canInstall, runInstall } from "#/pwa/install-store";
import type { Command } from "../palette/command";

/** Install the app: shown while the browser offers an install prompt or the iOS instructions apply. */
export const commands: readonly Command[] = [
	{
		id: "install-app",
		label: m.pwa_install_label,
		keywords: m.pwa_install_keywords,
		icon: "download",
		access: "any",
		available: canInstall,
		run: () => void runInstall(),
	},
];
