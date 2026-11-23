import { useLocation } from "@tanstack/react-router";
import * as m from "motion/react-m";
import { Icon } from "#/components/icon/icon";
import { m as messages } from "#/i18n/paraglide/messages.js";
import { duration, ease } from "#/lib/motion";
import { AppLink, type AppLinkProps } from "../app-link";
import { activeNavId, type NavItem } from "../route-manifest";
import { navLabel } from "../route-titles";

/** The nav item the current address lights up. */
export function useActiveNavId(): string {
	return activeNavId(useLocation().pathname);
}

/**
 * One sidebar item. A member-only item shows a lock to a guest and says why in words for
 * assistive technology. The active background is a single element shared by every item, so it
 * slides from the old item to the new one.
 */
export function SidebarItem({
	item,
	guest,
	active,
	...props
}: Omit<AppLinkProps, "href"> & {
	item: NavItem;
	guest: boolean;
	active: boolean;
}) {
	const target = guest && item.guest ? item.guest : item;
	const locked = item.member === true && guest;
	return (
		<AppLink
			{...props}
			href={target.route}
			className="nav-item"
			aria-current={active ? "page" : undefined}
			data-nav={item.id}
		>
			{active ? <NavIndicator /> : null}
			<Icon name={target.icon} size={18} />
			<span className="nav-item__label">{navLabel(item)}</span>
			{locked ? (
				<span className="sr-only">
					, {messages.common_nav_sign_in_required()}
				</span>
			) : null}
			{locked ? (
				<span className="nav-item__end" aria-hidden="true">
					<Icon name="lock" size={14} />
				</span>
			) : null}
		</AppLink>
	);
}

/** The sliding active background; it moves between items in `--dur-2`. */
export function NavIndicator({ group = "nav" }: { group?: string }) {
	return (
		<m.span
			layoutId={`${group}-indicator`}
			className="nav-indicator"
			aria-hidden="true"
			transition={{ duration: duration[2] / 1000, ease: [...ease.out] }}
		/>
	);
}
