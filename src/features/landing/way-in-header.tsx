import type { ReactNode } from "react";
import { AppLink } from "#/app/app-link";
import { LocaleSwitch } from "#/app/shell/locale-switch";
import { ThemeToggle } from "#/app/shell/theme-toggle";
import { useHomeHref } from "#/app/system-screens/system-page";
import { BrandMark } from "#/components/ui/display/brand-mark";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import "#/app/shell/shell.css";
import "#/app/system-screens/system-screens.css";
import "./landing.css";

/**
 * The header of the pages with no app chrome: brand, an optional centre navigation, then
 * language, theme and the page's own actions at the right. The landing page's is sticky.
 */
export function WayInHeader({
	nav,
	actions,
	sticky = false,
}: {
	nav?: ReactNode;
	actions?: ReactNode;
	sticky?: boolean;
}) {
	const home = useHomeHref();
	return (
		<header className={cn("wi-head", sticky && "wi-head--sticky")}>
			<AppLink
				href={home}
				className="brand wi-head__brand"
				aria-label={m.common_app_name()}
			>
				<BrandMark size={28} className="brand__mark" />
				<span className="brand__word" aria-hidden="true">
					Ariadnev<span>Feed</span>
				</span>
			</AppLink>
			{nav ?? <span className="wi-head__spacer" />}
			<div className="wi-head__end">
				<LocaleSwitch />
				<ThemeToggle className="topbar-icon" />
				{actions}
			</div>
		</header>
	);
}
