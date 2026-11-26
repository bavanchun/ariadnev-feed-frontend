import { Icon } from "#/components/icon/icon";
import { Banner } from "#/components/ui/feedback/banner";
import { m } from "#/i18n/paraglide/messages.js";
import { useFeature } from "#/lib/query/availability";
import { OrRule, ProviderButton, useDomId } from "./form-parts";
import "./auth.css";

/** Why a sign-in did not finish, from the code the callback adds to the address. */
export function SignInErrorBanner({ code }: { code: string | undefined }) {
	if (!code) return null;
	const text =
		code === "access_denied"
			? m.auth_error_denied()
			: code === "unavailable"
				? m.auth_error_unavailable()
				: m.auth_error_generic();
	return <Banner tone="neg" title={m.auth_error_title()} text={text} />;
}

/**
 * The ways in the product has today: GitHub, as a form that posts the page to return to, which
 * is off with its reason until sign-in is connected; Google and email, shown off with their
 * reason instead of hidden.
 */
export function ProviderOptions({ returnTo }: { returnTo: string | null }) {
	const connected = useFeature("signIn") === "available";
	const noteId = useDomId("au-github-note");
	const googleNoteId = useDomId("au-google-note");
	return (
		<>
			<div className="au-providers">
				<form method="post" action="/auth/github">
					{returnTo ? (
						<input type="hidden" name="return" value={returnTo} />
					) : null}
					<ProviderButton
						provider="github"
						type="submit"
						disabled={!connected}
						aria-describedby={connected ? undefined : noteId}
					/>
				</form>
				{connected ? null : (
					<p className="au-hint" id={noteId}>
						<Icon name="info" size={16} />
						<span>{m.auth_sign_in_not_connected()}</span>
					</p>
				)}
				<ProviderButton
					provider="google"
					disabled
					aria-describedby={googleNoteId}
				/>
				<p className="au-hint" id={googleNoteId}>
					<Icon name="info" size={16} />
					<span>{m.auth_unavailable_google()}</span>
				</p>
			</div>
			<OrRule />
			<p className="au-hint">
				<Icon name="mail" size={16} />
				<span>{m.auth_unavailable_email()}</span>
			</p>
		</>
	);
}
