import type { ReactNode } from "react";
import { safeReturnPath } from "#/app/access";
import { AppLink } from "#/app/app-link";
import { findRoute } from "#/app/route-manifest";
import { routeTitle } from "#/app/route-titles";
import { Icon } from "#/components/icon/icon";
import { EmptyState } from "#/components/ui/states/empty-state";
import { ButtonLink } from "#/features/landing/button-link";
import { m } from "#/i18n/paraglide/messages.js";
import { AuthFrame, AuthHead } from "./auth-frame";
import { ProviderOptions, SignInErrorBanner } from "./provider-options";
import { SignInAside } from "./sign-in-aside";
import { withReturn } from "./sign-in-card";
import "./auth.css";

/** The page a `return` value leads to, named for the sign-in subtitle; the path itself if unknown. */
function destinationName(returnTo: string): string {
	const path = returnTo.split(/[?#]/)[0] ?? returnTo;
	const route = findRoute(path);
	return route ? routeTitle(route) : path;
}

export type AuthSearch = { return?: string; error?: string; token?: string };

/** Reads the address's query into what the auth pages use; anything else is dropped. */
export function validateAuthSearch(
	search: Record<string, unknown>,
): AuthSearch {
	const text = (value: unknown) =>
		typeof value === "string" && value ? value : undefined;
	return {
		return: text(search.return),
		error: text(search.error),
		token: text(search.token),
	};
}

export function SignInPage({ search }: { search: AuthSearch }) {
	const returnTo = safeReturnPath(search.return);
	return (
		<AuthFrame
			aside={<SignInAside />}
			actions={
				<ButtonLink
					variant="ghost"
					size="sm"
					href={withReturn("/sign-up", returnTo)}
				>
					{m.common_route_sign_up()}
				</ButtonLink>
			}
		>
			<AuthHead
				title={m.auth_sign_in_h1()}
				sub={
					returnTo
						? m.auth_sign_in_to_return({ page: destinationName(returnTo) })
						: m.auth_sign_in_sub()
				}
			/>
			<div className="au-card">
				<SignInErrorBanner code={search.error} />
				<ProviderOptions returnTo={returnTo} />
			</div>
			<p className="au-alt">
				<span>{m.auth_sign_in_no_account()}</span>
				<AppLink href={withReturn("/sign-up", returnTo)}>
					{m.auth_sign_in_create()}
				</AppLink>
			</p>
		</AuthFrame>
	);
}

export function SignUpPage({ search }: { search: AuthSearch }) {
	const returnTo = safeReturnPath(search.return);
	return (
		<AuthFrame
			actions={
				<ButtonLink
					variant="ghost"
					size="sm"
					href={withReturn("/sign-in", returnTo)}
				>
					{m.common_top_sign_in()}
				</ButtonLink>
			}
		>
			<AuthHead title={m.auth_sign_up_h1()} sub={m.auth_sign_up_sub()} />
			<div className="au-card">
				<SignInErrorBanner code={search.error} />
				<p className="au-hint">
					<Icon name="github" size={16} />
					<span>{m.auth_sign_up_github_text()}</span>
				</p>
				<ProviderOptions returnTo={returnTo} />
			</div>
			<p className="au-alt">
				<span>{m.auth_sign_up_have()}</span>
				<AppLink href={withReturn("/sign-in", returnTo)}>
					{m.auth_sign_up_sign_in()}
				</AppLink>
			</p>
		</AuthFrame>
	);
}

/** A screen of the flow whose feature does not exist yet: the card holds the honest state. */
function UnavailableScreen({
	title,
	text,
	heading,
	actions,
}: {
	title: string;
	text: string;
	heading: string;
	actions: ReactNode;
}) {
	return (
		<AuthFrame>
			<AuthHead title={heading} />
			<div className="au-card">
				<EmptyState
					size="tile"
					icon="info"
					headingLevel="h2"
					title={title}
					text={`${text} ${m.auth_unavailable_option()}`}
					actions={actions}
				/>
			</div>
		</AuthFrame>
	);
}

const toSignIn = (
	<ButtonLink variant="primary" href="/sign-in">
		{m.common_top_sign_in()}
	</ButtonLink>
);

export function CheckEmailPage() {
	return (
		<UnavailableScreen
			heading={m.auth_check_h1()}
			title={m.auth_unavailable_check_email_title()}
			text={m.auth_unavailable_check_email_text()}
			actions={toSignIn}
		/>
	);
}

export function ForgotPasswordPage() {
	return (
		<UnavailableScreen
			heading={m.auth_forgot_h1()}
			title={m.auth_unavailable_forgot_title()}
			text={m.auth_unavailable_forgot_text()}
			actions={toSignIn}
		/>
	);
}

export function ResetPasswordPage() {
	return (
		<UnavailableScreen
			heading={m.auth_reset_h1()}
			title={m.auth_unavailable_reset_title()}
			text={m.auth_unavailable_reset_text()}
			actions={toSignIn}
		/>
	);
}

export function OnboardingPage() {
	return (
		<UnavailableScreen
			heading={m.common_route_onboarding()}
			title={m.auth_unavailable_onboarding_title()}
			text={m.auth_unavailable_onboarding_text()}
			actions={
				<ButtonLink variant="primary" href="/home">
					{m.auth_unavailable_onboarding_continue()}
				</ButtonLink>
			}
		/>
	);
}
