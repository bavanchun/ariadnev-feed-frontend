import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { Sheet } from "#/components/ui/overlays/sheet";
import { m } from "#/i18n/paraglide/messages.js";
import { useSession } from "#/lib/query/session";
import { isAdmin, signInHref } from "../access";
import { AppLink } from "../app-link";
import {
	accountNav,
	adminNav,
	kitNav,
	type NavItem,
	primaryNav,
} from "../route-manifest";
import { navLabel } from "../route-titles";
import { useActiveNavId } from "./nav-link";

const byId = (id: string): NavItem => {
	const found = primaryNav.find((item) => item.id === id);
	if (!found) throw new Error(`Unknown nav item: ${id}`);
	return found;
};

function target(item: NavItem, guest: boolean) {
	return guest && item.guest ? item.guest : item;
}

/**
 * The phone's bottom bar: four pages and More, which opens the rest of the navigation in a
 * sheet. Hidden from 768 px, where the sidebar takes over.
 */
export function TabBar() {
	const session = useSession();
	const guest = session === null;
	const active = useActiveNavId();
	const [more, setMore] = useState(false);
	// A guest's fourth tab is search; a member's is the saved list.
	const items = [
		byId("home"),
		byId("rankings"),
		byId("feed"),
		byId(guest ? "search" : "saved"),
	];
	return (
		<nav className="tabbar" aria-label={m.common_a11y_tab_nav()}>
			{items.map((item) => (
				<AppLink
					key={item.id}
					href={target(item, guest).route}
					className="tabbar__item"
					aria-current={active === item.id ? "page" : undefined}
				>
					<Icon name={target(item, guest).icon} size={20} />
					<span>{navLabel(item)}</span>
				</AppLink>
			))}
			<button
				type="button"
				className="tabbar__item"
				aria-haspopup="dialog"
				onClick={() => setMore(true)}
			>
				<Icon name="menu" size={20} />
				<span>{m.common_nav_more()}</span>
			</button>
			<MoreSheet
				open={more}
				onOpenChange={setMore}
				guest={guest}
				admin={isAdmin(session)}
			/>
		</nav>
	);
}

function MoreSheet({
	open,
	onOpenChange,
	guest,
	admin,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	guest: boolean;
	admin: boolean;
}) {
	const here = useLocation();
	const close = () => onOpenChange(false);
	const row = (item: NavItem) => {
		const to = target(item, guest);
		const locked = item.member === true && guest;
		return (
			<li key={item.id}>
				<AppLink href={to.route} className="list-row" onClick={close}>
					<Icon name={to.icon} size={18} />
					<span className="list-row__main">
						<span className="list-row__title">
							{navLabel(item)}
							{locked ? (
								<span className="sr-only">
									, {m.common_nav_sign_in_required()}
								</span>
							) : null}
						</span>
					</span>
					{locked ? (
						<span className="list-row__end" aria-hidden="true">
							<Icon name="lock" size={14} />
						</span>
					) : null}
				</AppLink>
			</li>
		);
	};
	return (
		<Sheet
			open={open}
			onOpenChange={onOpenChange}
			title={m.common_nav_more()}
			side={false}
		>
			{guest ? (
				<div className="sheet-actions">
					<Button
						variant="secondary"
						render={
							<AppLink
								href={signInHref(`${here.pathname}${here.searchStr}`)}
								onClick={close}
							/>
						}
					>
						{m.common_top_sign_in()}
					</Button>
					<Button
						variant="primary"
						render={<AppLink href="/sign-up" onClick={close} />}
					>
						{m.common_top_get_started()}
					</Button>
				</div>
			) : null}
			<ul className="list">{primaryNav.map(row)}</ul>
			{guest ? null : (
				<>
					<hr className="sheet-divider" />
					<ul className="list">{accountNav.map(row)}</ul>
				</>
			)}
			{admin ? (
				<>
					<hr className="sheet-divider" />
					<ul className="list">{adminNav.map(row)}</ul>
				</>
			) : null}
			<hr className="sheet-divider" />
			<ul className="list">{row(kitNav)}</ul>
		</Sheet>
	);
}
