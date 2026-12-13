import { Button } from "#/components/ui/actions";
import { Avatar } from "#/components/ui/display/avatar";
import { Badge } from "#/components/ui/display/badge";
import { Card } from "#/components/ui/display/card";
import { m } from "#/i18n/paraglide/messages.js";
import { CSRF_FORM_FIELD } from "#/lib/csrf-form";
import type { SessionSummary } from "#/server/session/summary";

/**
 * The profile card: avatar, display name, GitHub login and the roles the backend reports. It
 * takes the session's summary, so it shows exactly what the browser may know about the person.
 * Sign-out posts to the server, which ends the session and answers with a redirect.
 */
export function AccountProfile({
	session,
	csrfToken,
}: {
	session: SessionSummary;
	/** The session's CSRF token; the live screen passes it, a kit screen has none. */
	csrfToken?: string | null;
}) {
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
				{csrfToken ? (
					<input type="hidden" name={CSRF_FORM_FIELD} value={csrfToken} />
				) : null}
				<Button type="submit" variant="secondary" iconStart="log-out">
					{m.account_action_sign_out()}
				</Button>
			</form>
		</Card>
	);
}
