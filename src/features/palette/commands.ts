import { signInHref } from "#/app/access";
import { helpControl } from "#/app/palette-control";
import { getSingleKey, setSingleKey } from "#/app/shortcuts/single-key";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { switchLocale } from "#/lib/locale/switch-locale";
import { setMotionPreference } from "#/lib/motion";
import { setTheme } from "#/lib/theme";
import type { Command } from "./command";

/** The top bar's theme button, so the new theme grows from it as it does when it is pressed. */
function themeButton(): Element | null {
	return document.querySelector(
		`.topbar button[aria-label="${m.common_theme_to_light()}"], .topbar button[aria-label="${m.common_theme_to_dark()}"]`,
	);
}

/** What every visitor can do from the palette. Screens add theirs in their own `commands.ts`. */
export const commands: readonly Command[] = [
	{
		id: "theme",
		label: m.palette_cmd_theme,
		keywords: m.palette_cmd_theme_keywords,
		icon: "sun",
		access: "any",
		run: () => {
			const next =
				document.documentElement.dataset.theme === "light" ? "dark" : "light";
			setTheme(next, themeButton());
		},
	},
	{
		id: "locale",
		label: m.palette_cmd_locale,
		keywords: m.palette_cmd_locale_keywords,
		icon: "language",
		access: "any",
		run: () => switchLocale(getLocale() === "vi" ? "en" : "vi"),
	},
	{
		id: "motion",
		label: m.palette_cmd_motion,
		keywords: m.palette_cmd_motion_keywords,
		icon: "pause",
		access: "any",
		run: ({ notify }) => {
			const reduce = document.documentElement.dataset.motion !== "reduce";
			setMotionPreference(reduce ? "reduce" : "auto");
			notify(reduce ? m.palette_cmd_motion_on() : m.palette_cmd_motion_off());
		},
	},
	{
		id: "single-key",
		label: m.palette_cmd_single_key,
		keywords: m.palette_cmd_single_key_keywords,
		icon: "keyboard",
		access: "any",
		run: ({ notify }) => {
			const on = !getSingleKey();
			setSingleKey(on);
			notify(
				on ? m.palette_cmd_single_key_on() : m.palette_cmd_single_key_off(),
			);
		},
	},
	{
		id: "help",
		label: m.palette_cmd_help,
		keywords: m.palette_cmd_help_keywords,
		icon: "keyboard",
		access: "any",
		run: () => helpControl.open(),
	},
	{
		id: "sign-in",
		label: m.palette_cmd_sign_in,
		keywords: m.palette_cmd_sign_in_keywords,
		icon: "log-in",
		access: "guest-only",
		run: ({ navigate, location }) => navigate(signInHref(location)),
	},
];
