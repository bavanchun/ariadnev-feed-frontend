import type { ReactNode } from "react";
import { cn } from "#/lib/cn";
import { rootRoute } from "../root-context";
import { AdminSubnav } from "../shell/admin-subnav";
import { useRail } from "../shell/rail";
import { Sidebar } from "../shell/sidebar";
import { SkipLink } from "../shell/skip-link";
import { TabBar } from "../shell/tab-bar";
import { TopBar } from "../shell/top-bar";
import "../shell/shell.css";
import "../transitions/transitions.css";

/**
 * The frame of the app and admin layouts: skip link, top bar, sidebar (or rail), the main
 * region and the phone tab bar. The layout routes and the kit's screen frame both render this,
 * so a kit screen has exactly the width and chrome it has in the product.
 */
export function ShellFrame({
	layout,
	children,
	onSignOut,
}: {
	layout: "app" | "admin";
	children: ReactNode;
	onSignOut?: () => void;
}) {
	const { rail } = rootRoute.useRouteContext();
	const collapsed = useRail(rail);
	return (
		<div className="app app--tabbed">
			<SkipLink />
			<TopBar onSignOut={onSignOut} />
			<div className={cn("shell", collapsed && "is-rail")}>
				<Sidebar collapsed={collapsed} admin={layout === "admin"} />
				<main id="av-main" className="main" tabIndex={-1}>
					{layout === "admin" ? <AdminSubnav /> : null}
					<div className="screen-host">{children}</div>
				</main>
			</div>
			<TabBar />
		</div>
	);
}
