import { useLocation } from "@tanstack/react-router";
import { Icon } from "#/components/icon/icon";
import { Button, buttonVariants } from "#/components/ui/actions";
import { Avatar, initialsOf } from "#/components/ui/display/avatar";
import { Menu, type MenuEntry } from "#/components/ui/overlays/menu";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { useCsrfToken, useSession } from "#/lib/query/session";
import { useInstallAction } from "#/pwa/use-install-action";
import { isAdmin, signInHref } from "../access";
import { AppLink } from "../app-link";
import { accountNav, routeById } from "../route-manifest";
import { navLabel } from "../route-titles";
import { NavTooltip } from "./nav-tooltip";
import { submitSignOut } from "./sign-out";

/**
 * Who is using the app. A guest sees Sign in (which returns here afterwards) and Get started;
 * a member sees the notifications bell and the account menu. Signing out posts the session's
 * CSRF token to the server; the item shows once the token is known, or whenever the caller
 * gives a handler of its own.
 */
export function SessionArea({ onSignOut }: { onSignOut?: () => void }) {
	const session = useSession();
	const location = useLocation();
	const csrfToken = useCsrfToken(session !== null);
	const signOut =
		onSignOut ?? (csrfToken ? () => submitSignOut(csrfToken) : undefined);
	const here = `${location.pathname}${location.searchStr}`;
	const install = useInstallAction();

	if (!session) {
		return (
			<>
				<Button
					variant="ghost"
					size="sm"
					className="hide-sm"
					render={<AppLink href={signInHref(here)} />}
				>
					{m.common_top_sign_in()}
				</Button>
				<Button
					variant="primary"
					size="sm"
					render={<AppLink href="/sign-up" />}
				>
					{m.common_top_get_started()}
				</Button>
			</>
		);
	}

	const items: MenuEntry[] = [
		{ kind: "heading", label: session.displayName },
		...accountNav.map((item) => ({
			label: navLabel(item),
			icon: item.icon,
			href: item.route,
		})),
		...(isAdmin(session)
			? [
					{ kind: "separator" as const },
					{
						label: m.common_nav_admin(),
						icon: routeById("admin").icon,
						href: "/admin",
					},
				]
			: []),
		...(install
			? [
					{ kind: "separator" as const },
					{
						label: m.pwa_install_label(),
						icon: "download" as const,
						onSelect: install,
					},
				]
			: []),
		...(signOut
			? [
					{ kind: "separator" as const },
					{
						label: m.common_user_sign_out(),
						icon: "log-out" as const,
						tone: "danger" as const,
						onSelect: signOut,
					},
				]
			: []),
	];

	return (
		<>
			<NavTooltip text={m.common_a11y_notifications()} side="bottom" always>
				<AppLink
					href="/notifications"
					className={cn(
						buttonVariants({ variant: "ghost", square: true }),
						"topbar-icon",
					)}
					aria-label={m.common_a11y_notifications()}
				>
					<Icon name="bell" size={16} />
				</AppLink>
			</NavTooltip>
			<Menu
				label={m.common_a11y_user_menu()}
				side="bottom"
				align="end"
				items={items}
				trigger={
					<button
						type="button"
						className="user-trigger"
						// The initials are on screen, so the name starts with them: a reader who sees
						// "DE" can say it, and the name still says what the button opens.
						aria-label={`${initialsOf(session.displayName)}, ${m.common_a11y_user_menu()}`}
					>
						<Avatar
							name={session.displayName}
							src={session.avatarUrl ?? undefined}
							size="sm"
						/>
					</button>
				}
			/>
		</>
	);
}
