import type { ReactNode } from "react";
import { BrandMark } from "#/components/ui/display/brand-mark";
import { m } from "#/i18n/paraglide/messages.js";
import { useSession } from "#/lib/query/session";
import { AppLink } from "../app-link";
import { LocaleSwitch } from "../shell/locale-switch";
import { ThemeToggle } from "../shell/theme-toggle";
import "../shell/shell.css";
import "./system-screens.css";

/** Where "home" is: guests have the landing page, members their dashboard. */
export function useHomeHref(): string {
	return useSession() ? "/home" : "/";
}

/** The header of a page with no app chrome: brand, then language and theme at the right. */
export function SystemHeader() {
	const home = useHomeHref();
	return (
		<header className="wi-head">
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
			<span className="wi-head__spacer" />
			<div className="wi-head__end">
				<LocaleSwitch />
				<ThemeToggle className="topbar-icon" />
			</div>
		</header>
	);
}

/**
 * A system screen: the header, then the message on one side (title, lead, actions, extras) and
 * a figure on the other. `embedded` drops the header and the page's own height, for showing a
 * screen inside the kit.
 */
export function SystemPage({
	kind,
	title,
	text,
	actions,
	extra,
	art,
	embedded = false,
}: {
	kind: "nf" | "fb" | "err";
	title: ReactNode;
	text?: ReactNode;
	actions?: ReactNode;
	extra?: ReactNode;
	art?: ReactNode;
	embedded?: boolean;
}) {
	return (
		<div className={`sx sx--${kind}${embedded ? " sx--embedded" : ""}`}>
			{embedded ? null : <SystemHeader />}
			<div className="sx-body">
				<div className="sx-copy">
					{/* One h1 per page: a screen shown inside the kit is a section below the page's own. */}
					{embedded ? (
						<h3 className="sx-h1">{title}</h3>
					) : (
						<h1 className="sx-h1" tabIndex={-1}>
							{title}
						</h1>
					)}
					{text ? <p className="sx-lead">{text}</p> : null}
					{actions ? <div className="sx-actions">{actions}</div> : null}
					{extra}
				</div>
				{art ? <div className="sx-art">{art}</div> : null}
			</div>
		</div>
	);
}
