import { Button } from "#/components/ui/actions";
import { Avatar } from "#/components/ui/display/avatar";
import { Badge } from "#/components/ui/display/badge";
import { Card } from "#/components/ui/display/card";
import { m } from "#/i18n/paraglide/messages.js";
import type { SessionSummary } from "#/server/session/summary";

/**
 * The profile card: avatar, display name, GitHub login and the roles the backend reports. It
 * takes the session's summary, so it shows exactly what the browser may know about the person.
 * Sign-out posts to the server, which ends the session and answers with a redirect.
 */
export function AccountProfile({ session }: { session: SessionSummary }) {
	return (
		<Card as="section" className="acc-me">
			<Avatar
				size="xl"
				name={session.displayName}
				src={session.avatarUrl ?? undefined}
			/>
			<div className="acc-me__text">
				<h2 className="acc-me__name">{session.displayName}</h2>
				<span className="t-sm t-secondary">@{session.githubLogin}</span>
				{session.roles.length > 0 ? (
					<div className="acc-me__roles">
						{session.roles.map((role) => (
							<Badge key={role}>{role}</Badge>
						))}
					</div>
				) : null}
			</div>
			<form method="post" action="/auth/sign-out">
				<Button type="submit" variant="secondary" iconStart="log-out">
					{m.account_action_sign_out()}
				</Button>
			</form>
		</Card>
	);
}
