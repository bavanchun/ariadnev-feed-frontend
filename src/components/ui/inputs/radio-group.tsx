import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "#/lib/cn";
import { CheckField } from "./check-field";
import "./inputs.css";

export type RadioGroupProps = {
	value?: string;
	defaultValue?: string;
	onValueChange?: (value: string) => void;
	/** Names the group for assistive technology. */
	"aria-label": string;
	name?: string;
	disabled?: boolean;
	className?: string;
	children: React.ReactNode;
};

/** A row of radios; arrow keys move between them. */
export function RadioGroup({
	onValueChange,
	className,
	children,
	...props
}: RadioGroupProps) {
	return (
		<BaseRadioGroup
			{...props}
			onValueChange={(next) => onValueChange?.(String(next))}
			className={cn("av-cluster", className)}
		>
			{children}
		</BaseRadioGroup>
	);
}

export function Radio({
	value,
	label,
	disabled,
}: {
	value: string;
	label: string;
	disabled?: boolean;
}) {
	return (
		<CheckField disabled={disabled}>
			<BaseRadio.Root value={value} disabled={disabled} className="av-radio">
				<BaseRadio.Indicator keepMounted className="av-radio__dot" />
			</BaseRadio.Root>
			<span className="av-check__text">
				<span className="av-check__label">{label}</span>
			</span>
		</CheckField>
	);
}
