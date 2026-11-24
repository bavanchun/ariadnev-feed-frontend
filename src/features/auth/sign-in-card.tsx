import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions/button";
import { Segmented } from "#/components/ui/inputs/segmented";
import { m } from "#/i18n/paraglide/messages.js";
import {
	EmailField,
	emailError,
	OrRule,
	PasswordField,
	ProviderButton,
	useDomId,
} from "./form-parts";
import { emailProblem } from "./validation";
import "./auth.css";

export type SignInMethod = "password" | "magic";
export type SignInValue = {
	method: SignInMethod;
	email: string;
	password: string;
};

/** The link target of a step in the flow, carrying the page to come back to. */
export function withReturn(path: string, returnTo: string | null): string {
	return returnTo ? `${path}?return=${encodeURIComponent(returnTo)}` : path;
}

/**
 * The sign-in card with every option on: GitHub, Google and the email form with its password
 * or email-link method. `onSubmit` receives a valid form; while it runs the button shows it is
 * busy. `failure` is a banner the caller sets when the credentials were refused.
 */
export function SignInCard({
	returnTo,
	failure,
	onProvider,
	onSubmit,
}: {
	returnTo: string | null;
	failure?: ReactNode;
	onProvider: (provider: "github" | "google") => void;
	onSubmit: (value: SignInValue) => Promise<void> | void;
}) {
	const methodLabelId = useDomId("au-method");
	const [method, setMethod] = useState<SignInMethod>("password");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [emailProblemShown, setEmailProblemShown] = useState(false);
	const [passwordEmpty, setPasswordEmpty] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const emailInput = useRef<HTMLInputElement>(null);
	const passwordInput = useRef<HTMLInputElement>(null);

	const emailMessage = emailProblemShown
		? emailError(emailProblem(email))
		: null;

	const submit = async (event: FormEvent) => {
		event.preventDefault();
		if (submitting) return;
		const badEmail = emailProblem(email) !== null;
		const badPassword = method === "password" && password === "";
		setEmailProblemShown(true);
		setPasswordEmpty(badPassword);
		if (badEmail) return emailInput.current?.focus();
		if (badPassword) return passwordInput.current?.focus();
		setSubmitting(true);
		try {
			await onSubmit({ method, email: email.trim(), password });
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="au-card">
			<div className="au-providers">
				<ProviderButton
					provider="github"
					onClick={() => onProvider("github")}
				/>
				<ProviderButton
					provider="google"
					onClick={() => onProvider("google")}
				/>
			</div>
			<OrRule />
			<form
				className="au-form"
				noValidate
				aria-label={m.auth_sign_in_email_form()}
				onSubmit={submit}
			>
				<EmailField
					inputRef={emailInput}
					value={email}
					autoComplete="username"
					error={emailMessage}
					onChange={setEmail}
					onBlur={() => email.trim() && setEmailProblemShown(true)}
				/>
				<div className="av-field">
					<span className="av-field__label" id={methodLabelId}>
						{m.auth_method_label()}
					</span>
					<Segmented
						aria-label={m.auth_method_label()}
						className="au-method"
						value={method}
						onValueChange={(next) => setMethod(next as SignInMethod)}
						options={[
							{ value: "password", label: m.auth_method_password() },
							{ value: "magic", label: m.auth_method_magic() },
						]}
					/>
				</div>
				{method === "password" ? (
					<PasswordField
						inputRef={passwordInput}
						label={m.auth_pw_label()}
						autoComplete="current-password"
						value={password}
						error={passwordEmpty && !password ? m.auth_err_pw_empty() : null}
						onChange={(value) => {
							setPassword(value);
							if (value) setPasswordEmpty(false);
						}}
						labelEnd={
							<AppLink
								className="au-link-sm"
								href={withReturn("/forgot-password", returnTo)}
							>
								{m.auth_pw_forgot()}
							</AppLink>
						}
					/>
				) : (
					<p className="au-hint">
						<Icon name="mail" size={16} />
						<span>{m.auth_magic_hint()}</span>
					</p>
				)}
				<div className="au-form-error">{failure}</div>
				<Button
					type="submit"
					variant="primary"
					size="lg"
					block
					loading={submitting}
				>
					{method === "password"
						? m.auth_sign_in_submit()
						: m.auth_magic_submit()}
				</Button>
			</form>
		</div>
	);
}
