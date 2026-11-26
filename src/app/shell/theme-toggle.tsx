import { IconButton } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { setTheme, type Theme } from "#/lib/theme";
import { rootRoute } from "../root-context";
import { NavTooltip } from "./nav-tooltip";
import { useTheme } from "./use-theme";

/**
 * Switches between the dark and light theme with a circular reveal that grows from the button.
 * The icon shows what the button does: the sun in the dark theme, the moon in the light one.
 */
export function ThemeToggle({ className }: { className?: string }) {
	const { theme: initial } = rootRoute.useRouteContext();
	const theme = useTheme(initial);
	const label =
		theme === "dark" ? m.common_theme_to_light() : m.common_theme_to_dark();
	return (
		<NavTooltip text={label} side="bottom" always>
			<IconButton
				icon={theme === "dark" ? "sun" : "moon"}
				label={label}
				className={className}
				onClick={(event) => {
					const next: Theme = theme === "dark" ? "light" : "dark";
					setTheme(next, event.currentTarget);
				}}
			/>
		</NavTooltip>
	);
}
