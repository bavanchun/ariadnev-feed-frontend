import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { CheckField } from "./check-field";
import "./inputs.css";

export type SwitchProps = {
	label?: string;
	help?: string;
	checked?: boolean;
	defaultChecked?: boolean;
	onCheckedChange?: (checked: boolean) => void;
	disabled?: boolean;
	name?: string;
	/** Names the switch when it has no visible label. */
	"aria-label"?: string;
	className?: string;
};

/** A switch whose knob slides with the spring ease. */
export function Switch({
	label,
	help,
	checked,
	defaultChecked,
	onCheckedChange,
	disabled,
	name,
	className,
	...rest
}: SwitchProps) {
	const control = (labelledBy?: string) => (
		<BaseSwitch.Root
			className="av-switch"
			checked={checked}
			defaultChecked={defaultChecked}
			onCheckedChange={onCheckedChange}
			disabled={disabled}
			name={name}
			aria-label={rest["aria-label"]}
			aria-labelledby={labelledBy}
		>
			<BaseSwitch.Thumb className="av-switch__thumb" />
		</BaseSwitch.Root>
	);
	if (!label) return control();
	return (
		<CheckField
			label={label}
			help={help}
			disabled={disabled}
			className={className}
		>
			{control}
		</CheckField>
	);
}
