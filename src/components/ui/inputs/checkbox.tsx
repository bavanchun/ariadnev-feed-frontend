import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import type { ComponentProps } from "react";
import { cn } from "#/lib/cn";
import { CheckField } from "./check-field";
import "./inputs.css";

export type CheckboxProps = {
	label?: string;
	help?: string;
	checked?: boolean;
	defaultChecked?: boolean;
	indeterminate?: boolean;
	onCheckedChange?: (checked: boolean) => void;
	/** The value inside a `CheckboxGroup`. */
	value?: string;
	disabled?: boolean;
	name?: string;
	"aria-label"?: string;
	className?: string;
};

export function Checkbox({
	label,
	help,
	className,
	disabled,
	...props
}: CheckboxProps) {
	const { "aria-label": ariaLabel, ...rest } = props;
	const control = (
		<BaseCheckbox.Root
			{...rest}
			disabled={disabled}
			aria-label={ariaLabel}
			className="av-checkbox"
		>
			<BaseCheckbox.Indicator keepMounted className="av-checkbox__mark" />
		</BaseCheckbox.Root>
	);
	if (!label) return control;
	return (
		<CheckField disabled={disabled} className={className}>
			{control}
			<span className="av-check__text">
				<span className="av-check__label">{label}</span>
				{help ? <span className="av-check__help">{help}</span> : null}
			</span>
		</CheckField>
	);
}

/** Checkboxes that share a value list. Give it a label through `aria-label`. */
export function CheckboxGroup({
	className,
	...props
}: ComponentProps<typeof BaseCheckboxGroup>) {
	return (
		<BaseCheckboxGroup
			{...props}
			className={cn("grid gap-3", className as string)}
		/>
	);
}
