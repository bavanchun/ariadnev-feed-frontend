import { type FormEvent, useId, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions/button";
import { Badge } from "#/components/ui/display/badge";
import { Checkbox } from "#/components/ui/inputs/checkbox";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import {
	EmailField,
	emailError,
	LinkButton,
	OrRule,
	PasswordField,
	ProviderButton,
	passwordError,
	StrengthMeter,
} from "./form-parts";
import { emailProblem, passwordProblem, strengthOf } from "./validation";
import "./auth.css";

export type SignUpValue = { email: string; password: string };

type Doc = "tos" | "privacy";
const docs: Record<Doc, { title: () => string; items: (() => string)[] }> = {
	tos: {
		title: m.auth_terms_tos,
		items: [m.auth_tos_1, m.auth_tos_2, m.auth_tos_3, m.auth_tos_4],
	},
	privacy: {
		title: m.auth_terms_privacy,
		items: [m.auth_pp_1, m.auth_pp_2, m.auth_pp_3, m.auth_pp_4],
	},
};

/** A short summary of one of the two documents the terms checkbox links to. */
function DocDialog({ doc, onClose }: { doc: Doc | null; onClose: () => void }) {
	const shown = doc ? docs[doc] : null;
	return (
		<Dialog
			open={doc !== null}
			onOpenChange={(open) => !open && onClose()}
			size="md"
			title={shown?.title() ?? ""}
			actions={
				<Button variant="secondary" onClick={onClose}>
					{m.auth_close()}
				</Button>
			}
		>
			<div className="au-doc">
				<p className="au-doc__note">
					<Badge tone="warn">{m.landing_proto_title()}</Badge>
					<span>{m.auth_doc_sample()}</span>
				</p>
				<ul className="au-doc__list">
					{shown?.items.map((item) => (
						<li key={item()}>{item()}</li>
					))}
				</ul>
			</div>
		</Dialog>
	);
}

/**
 * The sign-up card with every option on: the terms checkbox that gates all of them, GitHub,
 * Google, and the email form with a password strength meter. A provider or the form without the
 * terms ticked focuses the checkbox and says so.
 */
export function SignUpCard({
	onProvider,
	onSubmit,
}: {
	onProvider: (provider: "github" | "google") => void;
	onSubmit: (value: SignUpValue) => Promise<void> | void;
}) {
	const meterId = useId();
	const [accepted, setAccepted] = useState(false);
	const [termsShown, setTermsShown] = useState(false);
	const [doc, setDoc] = useState<Doc | null>(null);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [emailShown, setEmailShown] = useState(false);
	const [passwordShown, setPasswordShown] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const termsBox = useRef<HTMLDivElement>(null);
	const emailInput = useRef<HTMLInputElement>(null);
	const passwordInput = useRef<HTMLInputElement>(null);

	const strength = strengthOf(password, email);
	const emailMessage = emailShown ? emailError(emailProblem(email)) : null;
	const passwordMessage = passwordShown
		? passwordError(passwordProblem(strength))
		: null;

	const requireTerms = () => {
		if (accepted) return true;
		setTermsShown(true);
		termsBox.current?.querySelector<HTMLElement>("[role=checkbox]")?.focus();
		return false;
	};

	const submit = async (event: FormEvent) => {
		event.preventDefault();
		if (submitting) return;
		setEmailShown(true);
		setPasswordShown(true);
		if (!requireTerms()) return;
		if (emailProblem(email)) return emailInput.current?.focus();
		if (passwordProblem(strength)) return passwordInput.current?.focus();
		setSubmitting(true);
		try {
			await onSubmit({ email: email.trim(), password });
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="au-card">
			<div className="au-terms" ref={termsBox}>
				<Checkbox
					checked={accepted}
					onCheckedChange={(next) => setAccepted(next)}
					label={m.auth_terms_label()}
					help={m.auth_terms_help()}
				/>
				<p className="au-terms__read">
					<span>{m.auth_terms_read()}</span>
					<LinkButton onClick={() => setDoc("tos")}>
						{m.auth_terms_tos()}
					</LinkButton>
					<LinkButton onClick={() => setDoc("privacy")}>
						{m.auth_terms_privacy()}
					</LinkButton>
				</p>
				{termsShown && !accepted ? (
					<div className="av-field__error" role="alert">
						<Icon name="alert-circle" size={14} />
						<span>{m.auth_terms_err()}</span>
					</div>
				) : null}
			</div>
			<div className="au-providers">
				<ProviderButton
					provider="github"
					onClick={() => requireTerms() && onProvider("github")}
				/>
				<ProviderButton
					provider="google"
					onClick={() => requireTerms() && onProvider("google")}
				/>
			</div>
			<OrRule />
			<form
				className="au-form"
				noValidate
				aria-label={m.auth_sign_up_email_form()}
				onSubmit={submit}
			>
				<EmailField
					inputRef={emailInput}
					value={email}
					error={emailMessage}
					onChange={setEmail}
					onBlur={() => email.trim() && setEmailShown(true)}
				/>
				<PasswordField
					inputRef={passwordInput}
					label={m.auth_pw_new_label()}
					name="new-password"
					autoComplete="new-password"
					value={password}
					error={passwordMessage}
					describedBy={meterId}
					onChange={setPassword}
					onBlur={() => password && setPasswordShown(true)}
					below={
						<StrengthMeter id={meterId} strength={strength} withEmailRule />
					}
				/>
				<Button
					type="submit"
					variant="primary"
					size="lg"
					block
					loading={submitting}
				>
					{m.auth_sign_up_submit()}
				</Button>
			</form>
			<DocDialog doc={doc} onClose={() => setDoc(null)} />
		</div>
	);
}
