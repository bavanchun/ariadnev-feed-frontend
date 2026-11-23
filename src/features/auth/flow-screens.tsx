import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions/button";
import { ButtonLink } from "#/features/landing/button-link";
import { m } from "#/i18n/paraglide/messages.js";
import { AuthFrame, AuthHead } from "./auth-frame";
import {
	EmailField,
	emailError,
	LinkButton,
	PasswordField,
	passwordError,
	StrengthMeter,
} from "./form-parts";
import { MailPreview, ResendControl } from "./mail-parts";
import { withReturn } from "./sign-in-card";
import { emailProblem, passwordProblem, strengthOf } from "./validation";
import "./auth.css";

/** What the confirmation email is for: confirming a new account, or an email sign-in link. */
export type CheckEmailMode = "verify" | "magic";

/**
 * The screen after an email was sent: where it went, the message itself, a resend with its
 * wait, and a tip. `onOpen` stands in for following the link in the email.
 */
export function CheckEmailScreen({
	email,
	mode,
	onOpen,
	onResend,
	onUseOther,
}: {
	email: string;
	mode: CheckEmailMode;
	onOpen: () => void;
	onResend: () => Promise<void> | void;
	onUseOther: () => void;
}) {
	const verify = mode === "verify";
	return (
		<AuthFrame>
			<AuthHead
				title={m.auth_check_h1()}
				sub={verify ? m.auth_check_verify_text() : m.auth_check_magic_text()}
			/>
			<div className="au-sentto">
				<Icon name="mail" size={18} />
				<span className="au-sentto__main">
					<span className="au-sentto__label">{m.auth_check_sent_to()}</span>
					<strong className="au-sentto__email">{email}</strong>
				</span>
				<LinkButton onClick={onUseOther}>{m.auth_check_other()}</LinkButton>
			</div>
			<MailPreview
				subject={
					verify ? m.auth_mail_verify_subject() : m.auth_mail_magic_subject()
				}
				text={verify ? m.auth_mail_verify_text() : m.auth_mail_magic_text()}
				cta={verify ? m.auth_mail_verify_cta() : m.auth_mail_magic_cta()}
				onOpen={onOpen}
			/>
			<ResendControl email={email} onResend={onResend} />
			<p className="au-tip">
				<Icon name="info" size={16} />
				<span>{m.auth_check_tip()}</span>
			</p>
		</AuthFrame>
	);
}

/**
 * Forgot password: an email form, then a confirmation with the message that was sent, a resend
 * and a way back to a different address. Focus moves to the confirmation when it appears.
 */
export function ForgotPasswordScreen({
	returnTo,
	onSubmit,
	onOpenLink,
	onResend,
}: {
	returnTo: string | null;
	onSubmit: (email: string) => Promise<void> | void;
	onOpenLink: () => void;
	onResend: () => Promise<void> | void;
}) {
	const [email, setEmail] = useState("");
	const [shown, setShown] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [sentTo, setSentTo] = useState<string | null>(null);
	const emailInput = useRef<HTMLInputElement>(null);
	const status = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (sentTo) status.current?.focus();
	}, [sentTo]);

	const submit = async (event: FormEvent) => {
		event.preventDefault();
		if (submitting) return;
		setShown(true);
		if (emailProblem(email)) return emailInput.current?.focus();
		setSubmitting(true);
		try {
			await onSubmit(email.trim());
			setSentTo(email.trim());
		} finally {
			setSubmitting(false);
		}
	};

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
			<AuthHead title={m.auth_forgot_h1()} sub={m.auth_forgot_sub()} />
			<div className="au-stack">
				{sentTo ? (
					<>
						<div className="au-status" role="status" tabIndex={-1} ref={status}>
							<Icon name="check-circle" size={20} />
							<p>{m.auth_forgot_sent({ email: sentTo })}</p>
						</div>
						<MailPreview
							subject={m.auth_mail_reset_subject()}
							text={m.auth_mail_reset_text()}
							cta={m.auth_mail_reset_cta()}
							onOpen={onOpenLink}
						/>
						<ResendControl email={sentTo} onResend={onResend} />
						<p className="au-alt">
							<LinkButton
								onClick={() => {
									setSentTo(null);
									setEmail("");
									setShown(false);
								}}
							>
								{m.auth_check_other()}
							</LinkButton>
						</p>
					</>
				) : (
					<form
						className="au-form au-card"
						noValidate
						aria-label={m.common_route_forgot_password()}
						onSubmit={submit}
					>
						<EmailField
							inputRef={emailInput}
							value={email}
							autoComplete="username"
							error={shown ? emailError(emailProblem(email)) : null}
							onChange={setEmail}
							onBlur={() => email.trim() && setShown(true)}
						/>
						<Button
							type="submit"
							variant="primary"
							size="lg"
							block
							loading={submitting}
						>
							{m.auth_forgot_submit()}
						</Button>
					</form>
				)}
			</div>
			<p className="au-alt">
				<AppLink href={withReturn("/sign-in", returnTo)}>
					<Icon name="arrow-left" size={16} />
					<span>{m.auth_forgot_back()}</span>
				</AppLink>
			</p>
		</AuthFrame>
	);
}

/** Reset password: the new password with its strength meter and a repeat that must match. */
export function ResetPasswordScreen({
	onSubmit,
}: {
	onSubmit: (password: string) => Promise<void> | void;
}) {
	const meterId = useId();
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [passwordShown, setPasswordShown] = useState(false);
	const [confirmShown, setConfirmShown] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [done, setDone] = useState(false);
	const passwordInput = useRef<HTMLInputElement>(null);
	const confirmInput = useRef<HTMLInputElement>(null);
	const status = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (done) status.current?.focus();
	}, [done]);

	const strength = strengthOf(password, "");
	const confirmProblem = !confirm
		? m.auth_err_confirm_empty()
		: confirm !== password
			? m.auth_err_mismatch()
			: null;
	// A repeat that is already wrong says so as soon as the person leaves it.
	const confirmMessage = confirmShown ? confirmProblem : null;

	const submit = async (event: FormEvent) => {
		event.preventDefault();
		if (submitting) return;
		setPasswordShown(true);
		setConfirmShown(true);
		if (passwordProblem(strength)) return passwordInput.current?.focus();
		if (confirmProblem) return confirmInput.current?.focus();
		setSubmitting(true);
		try {
			await onSubmit(password);
			setDone(true);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<AuthFrame>
			<AuthHead title={m.auth_reset_h1()} sub={m.auth_reset_sub()} />
			<div className="au-stack">
				{done ? (
					<>
						<div
							className="au-status au-status--done"
							role="status"
							tabIndex={-1}
							ref={status}
						>
							<Icon name="check-circle" size={20} />
							<div>
								<p className="au-status__title">{m.auth_reset_done_title()}</p>
								<p>{m.auth_reset_done_text()}</p>
							</div>
						</div>
						<div className="au-cta">
							<ButtonLink variant="primary" iconStart="log-in" href="/sign-in">
								{m.common_top_sign_in()}
							</ButtonLink>
						</div>
					</>
				) : (
					<form
						className="au-form au-card"
						noValidate
						aria-label={m.common_route_reset_password()}
						onSubmit={submit}
					>
						<PasswordField
							inputRef={passwordInput}
							label={m.auth_pw_new_label()}
							name="new-password"
							autoComplete="new-password"
							value={password}
							error={
								passwordShown ? passwordError(passwordProblem(strength)) : null
							}
							describedBy={meterId}
							onChange={setPassword}
							onBlur={() => password && setPasswordShown(true)}
							below={
								<StrengthMeter
									id={meterId}
									strength={strength}
									withEmailRule={false}
								/>
							}
						/>
						<PasswordField
							inputRef={confirmInput}
							label={m.auth_reset_confirm()}
							name="confirm-password"
							autoComplete="new-password"
							value={confirm}
							error={confirmMessage}
							onChange={setConfirm}
							onBlur={() => confirm && setConfirmShown(true)}
						/>
						<Button
							type="submit"
							variant="primary"
							size="lg"
							block
							loading={submitting}
						>
							{m.auth_reset_submit()}
						</Button>
					</form>
				)}
			</div>
		</AuthFrame>
	);
}
