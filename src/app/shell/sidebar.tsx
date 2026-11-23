import { Icon } from "#/components/icon/icon";
import { useMediaQuery } from "#/components/ui/overlays/use-media-query";
import { m } from "#/i18n/paraglide/messages.js";
import { useSession } from "#/lib/query/session";
import { isAdmin } from "../access";
import { adminNav, kitNav, type NavItem, primaryNav } from "../route-manifest";
import { navLabel } from "../route-titles";
import { SidebarItem, useActiveNavId } from "./nav-link";
import { NavTooltip } from "./nav-tooltip";
import { toggleRail } from "./rail";

/**
 * The sidebar: the primary pages, the admin group for admins, and at the bottom the UI kit and
 * the rail toggle. Below 1100 px, and whenever the visitor collapsed it, it is the icon-only
 * rail, and each item then says its name in a tooltip.
 */
export function Sidebar({
	collapsed,
	admin = false,
}: {
	collapsed: boolean;
	/** The admin layout shows the admin group to everyone it lets in. */
	admin?: boolean;
}) {
	const session = useSession();
	const active = useActiveNavId();
	const wide = useMediaQuery("(min-width: 1100px)");
	const labelsHidden = collapsed || !wide;
	const guest = session === null;
	const showAdmin = admin || isAdmin(session);

	const item = (entry: NavItem) => (
		<NavTooltip key={entry.id} text={navLabel(entry)} active={labelsHidden}>
			<SidebarItem item={entry} guest={guest} active={active === entry.id} />
		</NavTooltip>
	);
	const toggleLabel = collapsed
		? m.common_a11y_expand_sidebar()
		: m.common_a11y_collapse_sidebar();

	return (
		<nav className="sidebar" aria-label={m.common_a11y_main_nav()}>
			<div className="nav-group">{primaryNav.map(item)}</div>
			{showAdmin ? (
				<div className="nav-group">
					<div className="nav-group__label" id="nav-admin-label">
						{m.common_nav_admin()}
					</div>
					<div className="nav-group__divider" aria-hidden="true" />
					{adminNav.map(item)}
				</div>
			) : null}
			<div className="sidebar__footer">
				{item(kitNav)}
				<NavTooltip text={toggleLabel} active={labelsHidden}>
					<button
						type="button"
						className="nav-item rail-toggle"
						aria-pressed={collapsed}
						onClick={() => toggleRail(collapsed)}
					>
						<Icon name="panel-left" size={18} />
						<span className="nav-item__label">{toggleLabel}</span>
					</button>
				</NavTooltip>
			</div>
		</nav>
	);
}
