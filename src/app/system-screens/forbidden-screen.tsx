import { useLocation } from "@tanstack/react-router";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { number } from "#/lib/format";
import { useSession } from "#/lib/query/session";
import { signInHref } from "../access";
import { AppLink } from "../app-link";
import { findRoute } from "../route-manifest";
import { routeTitle } from "../route-titles";
import { SystemPage, useHomeHref } from "./system-page";

const barWidths = [78, 64, 52, 40, 31];

// A board with its rows visible and its numbers hidden: the 403's figure.
function LockedFigure({ area }: { area: string }) {
	return (
		<figure
			className="sx-figure sx-locked"
			role="img"
			aria-label={m.common_sx_fb_art({ area })}
		>
			<figcaption className="sx-figure__head" aria-hidden="true">
				<span className="sx-locked__title">{area}</span>
				<span className="sx-locked__badge">
					<Icon name="lock" size={12} />
					{m.common_sx_fb_locked()}
				</span>
			</figcaption>
			<ol className="sx-locked__rows" aria-hidden="true">
				{barWidths.map((width, index) => (
					<li
						key={width}
						className="sx-locked__row"
						style={{ "--w": `${width}%` } as React.CSSProperties}
					>
						<span className="sx-locked__rank">{number(index + 1)}</span>
						<span className="sx-locked__bar" />
						<span className="sx-locked__num">
							<Icon name="lock" size={14} />
						</span>
					</li>
				))}
			</ol>
			<p className="sx-locked__cap" aria-hidden="true">
				{m.common_sx_fb_caption()}
			</p>
		</figure>
	);
}

/** The content of the 403 for one admin page. */
export function ForbiddenContent({
	path,
	embedded = false,
}: {
	path: string;
	embedded?: boolean;
}) {
	const session = useSession();
	const home = useHomeHref();
	const route = findRoute(path);
	const area = route ? routeTitle(route) : path;
	return (
		<SystemPage
			kind="fb"
			embedded={embedded}
			title={m.common_sx_fb_h1()}
			text={
				session
					? m.common_sx_fb_member({ role: m.common_role_member(), area })
					: m.common_sx_fb_guest({ area })
			}
			actions={
				<>
					{session ? (
						<Button
							variant="primary"
							iconStart="home"
							render={<AppLink href={home} />}
						>
							{m.common_sys_go_home()}
						</Button>
					) : (
						<Button
							variant="primary"
							iconStart="log-in"
							render={<AppLink href={signInHref(path)} />}
						>
							{m.common_sx_fb_sign_in()}
						</Button>
					)}
					<Button
						variant="secondary"
						iconStart="arrow-left"
						onClick={() => window.history.back()}
					>
						{m.common_sys_back()}
					</Button>
				</>
			}
			art={<LockedFigure area={area} />}
		/>
	);
}

/** The 403 page: an admin page opened by someone who is not an admin. */
export function ForbiddenScreen({ path }: { path?: string }) {
	const location = useLocation();
	return <ForbiddenContent path={path ?? location.pathname} />;
}
