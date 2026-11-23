import { useLocation } from "@tanstack/react-router";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { useSession } from "#/lib/query/session";
import { isAdmin } from "../access";
import { AppLink } from "../app-link";
import { paletteControl } from "../palette-control";
import { type Access, type RouteEntry, routeManifest } from "../route-manifest";
import { routeTitle } from "../route-titles";
import { CliffFigure } from "./cliff-figure";
import { searchTextOf, suggest } from "./suggestions";
import { SystemPage, useHomeHref } from "./system-page";

function allowedFor(access: Access, member: boolean, admin: boolean): boolean {
	if (access === "admin") return admin;
	if (access === "member") return member;
	if (access === "guest-only") return !member;
	return true;
}

// The pages worth offering: real routes the visitor may open, with no parameter in the path.
function offerable(member: boolean, admin: boolean): RouteEntry[] {
	return routeManifest.filter(
		(route) =>
			!route.path.includes("$") &&
			route.id !== "kit" &&
			allowedFor(route.access, member, admin),
	);
}

const startingPoints = ["rankings", "feed", "digest"];

/** The content of the 404, with the address that was not found. */
export function NotFoundContent({
	pathname,
	embedded = false,
}: {
	pathname: string;
	embedded?: boolean;
}) {
	const session = useSession();
	const home = useHomeHref();
	const member = session !== null;
	const offered = offerable(member, isAdmin(session));
	const close = suggest(pathname, offered);
	const list = close.length
		? close
		: offered.filter((route) => startingPoints.includes(route.id));
	const query = searchTextOf(pathname);

	return (
		<SystemPage
			kind="nf"
			embedded={embedded}
			title={m.common_sx_nf_h1()}
			text={m.common_sx_nf_text({ route: pathname })}
			actions={
				<>
					<Button
						variant="primary"
						iconStart="home"
						render={<AppLink href={home} />}
					>
						{m.common_sys_go_home()}
					</Button>
					<Button
						variant="secondary"
						iconStart="search"
						onClick={() => paletteControl.open(query)}
					>
						{query
							? m.common_sx_nf_search({ q: query })
							: m.common_sys_open_palette()}
					</Button>
				</>
			}
			extra={
				list.length ? (
					<nav className="sx-suggest" aria-labelledby="sx-suggest-h">
						<h2 className="sx-suggest__h" id="sx-suggest-h">
							{close.length
								? m.common_sx_nf_suggest()
								: m.common_sx_nf_instead()}
						</h2>
						<ul>
							{list.map((route) => (
								<li key={route.id}>
									<AppLink href={route.path}>
										<Icon name="arrow-right" size={16} />
										<span>{routeTitle(route)}</span>
										<span className="sx-suggest__route">{route.path}</span>
									</AppLink>
								</li>
							))}
						</ul>
					</nav>
				) : null
			}
			art={<CliffFigure route={pathname} />}
		/>
	);
}

/** The 404 page: a path that matches no page. */
export function NotFoundScreen({ pathname }: { pathname?: string }) {
	const location = useLocation();
	return <NotFoundContent pathname={pathname ?? location.pathname} />;
}
