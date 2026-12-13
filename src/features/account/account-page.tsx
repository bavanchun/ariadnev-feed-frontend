import { type ReactNode, useEffect, useRef } from "react";
import { AppLink } from "#/app/app-link";
import { accountNav } from "#/app/route-manifest";
import { navLabel } from "#/app/route-titles";
import { useActiveNavId } from "#/app/shell/nav-link";
import { Page } from "#/app/shell/page-header";
import { Icon } from "#/components/icon/icon";
import { Breadcrumbs, type Crumb } from "#/components/ui/display/breadcrumbs";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import "./account.css";

/**
 * The strip that moves between the account screens. It is the same tab strip on every width:
 * on a narrow screen it scrolls, and the current tab is brought into view.
 */
export function AccountSubnav({
	current,
	unread,
}: {
	current?: string;
	/** Unread notifications, shown on the notifications tab when there are any. */
	unread?: number;
}) {
	const active = useActiveNavId();
	const selected = current ?? active;
	const strip = useRef<HTMLDivElement>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: the current tab changes with `active`, which the effect reads from the DOM.
	useEffect(() => {
		const node = strip.current;
		const current = node?.querySelector<HTMLElement>('[aria-current="page"]');
		if (!node || !current || node.scrollWidth <= node.clientWidth) return;
		// The tab's place inside the strip, measured from the boxes: `offsetLeft` counts from
		// whichever ancestor is positioned, which is not the strip.
		const left =
			current.getBoundingClientRect().left -
			node.getBoundingClientRect().left +
			node.scrollLeft;
		node.scrollLeft = left - (node.clientWidth - current.offsetWidth) / 2;
	}, [selected]);
	return (
		<nav className="acc-subnav" aria-label={m.account_nav_label()}>
			<div ref={strip} className="tabs">
				{accountNav.map((item) => (
					<AppLink
						key={item.id}
						href={item.route}
						className="tab"
						aria-current={selected === item.id ? "page" : undefined}
					>
						<Icon name={item.icon} size={16} />
						<span>{navLabel(item)}</span>
						{item.id === "notifications" && unread ? (
							<>
								<span className="count">{number(unread)}</span>
								<span className="sr-only"> {m.account_nav_unread_sr()}</span>
							</>
						) : null}
					</AppLink>
				))}
			</div>
		</nav>
	);
}

/**
 * The frame of an account screen: the sub-navigation above the page header, then the screen.
 * `nav` is off for the screens that sit outside the account strip (saved, collections, import).
 */
export function AccountPage({
	title,
	lead,
	leadClassName,
	meta,
	actions,
	breadcrumbs,
	nav = true,
	className,
	width,
	current,
	unread,
	children,
}: {
	title: ReactNode;
	lead?: ReactNode;
	/** Extra classes for the lead line, such as a muted one for a placeholder. */
	leadClassName?: string;
	/** A line of facts under the lead. */
	meta?: ReactNode;
	actions?: ReactNode;
	breadcrumbs?: Crumb[];
	nav?: boolean;
	/** Extra classes for the page, such as a modifier the screen's styles key on. */
	className?: string;
	/** The page's content width; `narrow` for a single-column flow. */
	width?: "narrow";
	/** The account screen the strip marks as current; the address decides when left out. */
	current?: string;
	unread?: number;
	children?: ReactNode;
}) {
	return (
		<Page className={cn("acc-page", className)} width={width}>
			{nav ? <AccountSubnav current={current} unread={unread} /> : null}
			<header className="page-header acc-head">
				<div className="page-header__text">
					{breadcrumbs?.length ? <Breadcrumbs items={breadcrumbs} /> : null}
					<h1 className="t-h1 acc-title" tabIndex={-1}>
						{title}
					</h1>
					{lead ? <p className={cn("t-lead", leadClassName)}>{lead}</p> : null}
					{meta}
				</div>
				{actions ? <div className="page-header__actions">{actions}</div> : null}
			</header>
			{children}
		</Page>
	);
}
