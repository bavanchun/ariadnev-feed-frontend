import { Field as BaseField } from "@base-ui/react/field";
import type { ReactNode } from "react";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import "./inputs.css";

export type FieldProps = {
	label: string;
	/** Marks the field as not required, next to its label. */
	optional?: boolean;
	hint?: string;
	/** Shown instantly and announced; its presence marks the control invalid. */
	error?: string;
	/** Characters used and allowed, shown opposite the hint. */
	counter?: { count: number; max: number };
	disabled?: boolean;
	className?: string;
	children: ReactNode;
};

/**
 * A control with its label, hint and error. The control inside (`Input`, `Textarea`,
 * `SearchInput`, `Select`) is wired to them by Base UI: the label names it, and the hint and
 * the error describe it.
 */
export function Field({
	label,
	optional,
	hint,
	error,
	counter,
	disabled,
	className,
	children,
}: FieldProps) {
	return (
		<BaseField.Root
			className={cn("av-field", className)}
			invalid={error ? true : undefined}
			disabled={disabled}
		>
			<BaseField.Label className="av-field__label">
				{label}
				{optional ? (
					<span className="av-field__optional">
						{" "}
						({m.ui_inputs_optional()})
					</span>
				) : null}
			</BaseField.Label>
			{children}
			{hint || counter ? (
				<div className="av-field__foot">
					{hint ? (
						<BaseField.Description className="av-field__help">
							{hint}
						</BaseField.Description>
					) : null}
					{counter ? (
						<span
							className="av-field__counter"
							data-over={counter.count > counter.max ? "" : undefined}
						>
							{number(counter.count)} / {number(counter.max)}
						</span>
					) : null}
				</div>
			) : null}
			{error ? (
				<BaseField.Error match className="av-field__error" role="alert">
					<Icon name="alert-circle" size={14} />
					<span>{error}</span>
				</BaseField.Error>
			) : null}
		</BaseField.Root>
	);
}
