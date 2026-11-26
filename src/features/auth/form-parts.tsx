import { Field as BaseField } from "@base-ui/react/field";
import { type ReactNode, useId, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions/button";
import { IconButton } from "#/components/ui/actions/icon-button";
import { Input, InputWithEnd } from "#/components/ui/inputs/input";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import type { EmailProblem, PasswordProblem, Strength } from "./validation";
import "./auth.css";

/**
 * A labelled control with an optional link beside the label and an optional block under the
 * control (the strength meter). Built on Base UI's field like the design system's `Field`, which
 * has no slot for either; the error is announced and marks the control invalid.
 */
export function AuthField({
	label,
	labelEnd,
	below,
	error,
	children,
}: {
	label: string;
	labelEnd?: ReactNode;
	below?: ReactNode;
	error?: string | null;
	children: ReactNode;
}) {
	return (
		<BaseField.Root className="av-field" invalid={error ? true : undefined}>
			<div className="au-label-row">
				<BaseField.Label className="av-field__label">{label}</BaseField.Label>
				{labelEnd}
			</div>
			{children}
			{below}
			{error ? (
				<BaseField.Error match className="av-field__error" role="alert">
					<Icon name="alert-circle" size={14} />
					<span>{error}</span>
				</BaseField.Error>
			) : null}
		</BaseField.Root>
	);
}

const emailMessage: Record<EmailProblem, () => string> = {
	empty: m.auth_err_email_empty,
	format: m.auth_err_email_format,
};
const passwordMessage: Record<PasswordProblem, () => string> = {
	empty: m.auth_err_pw_empty,
	length: m.auth_err_pw_length,
	email: m.auth_err_pw_email,
	common: m.auth_err_pw_common,
	weak: m.auth_err_pw_weak,
};
export const emailError = (problem: EmailProblem | null) =>
	problem ? emailMessage[problem]() : null;
export const passwordError = (problem: PasswordProblem | null) =>
	problem ? passwordMessage[problem]() : null;

export function EmailField({
	value,
	error,
	autoComplete = "email",
	onChange,
	onBlur,
	inputRef,
}: {
	value: string;
	error?: string | null;
	autoComplete?: string;
	onChange: (value: string) => void;
	onBlur: () => void;
	inputRef?: React.Ref<HTMLInputElement>;
}) {
	return (
		<AuthField label={m.auth_email_label()} error={error}>
			<Input
				ref={inputRef}
				size="lg"
				type="email"
				name="email"
				autoComplete={autoComplete}
				inputMode="email"
				autoCapitalize="none"
				spellCheck={false}
				placeholder={m.auth_email_placeholder()}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				onBlur={onBlur}
			/>
		</AuthField>
	);
}

/** A password input with a show and hide button inside its right edge. */
export function PasswordField({
	label,
	labelEnd,
	below,
	describedBy,
	name = "password",
	autoComplete,
	value,
	error,
	onChange,
	onBlur,
	inputRef,
}: {
	label: string;
	labelEnd?: ReactNode;
	below?: ReactNode;
	describedBy?: string;
	name?: string;
	autoComplete: string;
	value: string;
	error?: string | null;
	onChange: (value: string) => void;
	onBlur?: () => void;
	inputRef?: React.Ref<HTMLInputElement>;
}) {
	const [shown, setShown] = useState(false);
	const toggleLabel = shown ? m.auth_pw_hide() : m.auth_pw_show();
	return (
		<AuthField label={label} labelEnd={labelEnd} below={below} error={error}>
			<InputWithEnd
				ref={inputRef}
				size="lg"
				type={shown ? "text" : "password"}
				name={name}
				autoComplete={autoComplete}
				autoCapitalize="none"
				spellCheck={false}
				aria-describedby={describedBy}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				onBlur={onBlur}
				end={
					<IconButton
						icon={shown ? "eye-off" : "eye"}
						label={toggleLabel}
						size="sm"
						variant="ghost"
						aria-pressed={shown}
						onClick={() => setShown((current) => !current)}
					/>
				}
			/>
		</AuthField>
	);
}

const meterLabel = [
	m.auth_meter_0,
	m.auth_meter_1,
	m.auth_meter_2,
	m.auth_meter_3,
	m.auth_meter_4,
] as const;

/** Four bars, the level in words, and the rules the password has to meet. */
export function StrengthMeter({
	strength,
	withEmailRule,
	id,
}: {
	strength: Strength;
	withEmailRule: boolean;
	id: string;
}) {
	const rules = [
		["length", m.auth_rule_length],
		...(withEmailRule ? ([["email", m.auth_rule_email]] as const) : []),
		["common", m.auth_rule_common],
	] as const;
	const level = meterLabel[strength.level]();
	return (
		<div className="au-strength" id={id}>
			<div className="au-meter" data-level={strength.level}>
				<span className="au-meter__bars" aria-hidden="true">
					<span />
					<span />
					<span />
					<span />
				</span>
				<span className="au-meter__label">{level}</span>
			</div>
			<ul className="au-rules">
				{rules.map(([rule, text]) => {
					const met = strength.rules[rule] && strength.level > 0;
					return (
						<li key={rule} className={cn(met && "is-ok")}>
							<Icon name={met ? "check" : "dot"} size={14} />
							<span>{text()}</span>
						</li>
					);
				})}
			</ul>
			<span className="sr-only" aria-live="polite">
				{strength.level > 0 ? m.auth_meter_sr({ level }) : ""}
			</span>
		</div>
	);
}

export function OrRule() {
	return (
		<p className="au-or">
			<span>{m.auth_or()}</span>
		</p>
	);
}

/** The text button the design uses inline, for opening a document or going back a step. */
export function LinkButton({
	children,
	onClick,
}: {
	children: ReactNode;
	onClick: () => void;
}) {
	return (
		<button type="button" className="au-linkbtn" onClick={onClick}>
			{children}
		</button>
	);
}

/** The two provider buttons; each is its own control so a screen can disable one. */
export function ProviderButton({
	provider,
	...props
}: {
	provider: "github" | "google";
} & Omit<React.ComponentProps<typeof Button>, "children">) {
	return (
		<Button
			variant="secondary"
			size="lg"
			block
			iconStart={provider}
			className="au-provider"
			{...props}
		>
			{m.auth_continue_with({
				provider:
					provider === "github"
						? m.auth_provider_github()
						: m.auth_provider_google(),
			})}
		</Button>
	);
}

/** An id for ties between a control and the block that describes it. */
export function useDomId(prefix: string): string {
	return `${prefix}-${useId().replaceAll(":", "")}`;
}
