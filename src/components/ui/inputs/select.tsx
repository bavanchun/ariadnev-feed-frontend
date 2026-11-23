import { Select as BaseSelect } from "@base-ui/react/select";
import { Icon } from "#/components/icon/icon";
import { cn } from "#/lib/cn";
import "./inputs.css";

export type SelectOption = { value: string; label: string; disabled?: boolean };

export type SelectProps = {
	options: SelectOption[];
	value?: string;
	defaultValue?: string;
	onValueChange?: (value: string) => void;
	/** Names the control when it has no `Field` label. */
	"aria-label"?: string;
	size?: "sm" | "md";
	disabled?: boolean;
	name?: string;
	className?: string;
};

/**
 * A single-choice select. The trigger is drawn like an input; the popup uses the glass layer,
 * keeps keyboard typeahead, closes on Escape and returns focus to the trigger.
 */
export function Select({
	options,
	value,
	defaultValue,
	onValueChange,
	size = "md",
	disabled,
	name,
	className,
	...rest
}: SelectProps) {
	const items = options.map((option) => ({
		value: option.value,
		label: option.label,
	}));
	return (
		<BaseSelect.Root
			items={items}
			value={value}
			defaultValue={defaultValue ?? options[0]?.value}
			onValueChange={(next) => {
				if (typeof next === "string") onValueChange?.(next);
			}}
			disabled={disabled}
			name={name}
		>
			<span className={cn("av-select-wrap", className)}>
				<BaseSelect.Trigger
					className={cn("av-select", size === "sm" && "av-select--sm")}
					aria-label={rest["aria-label"]}
				>
					<BaseSelect.Value />
				</BaseSelect.Trigger>
				<BaseSelect.Icon className="av-select__icon">
					<Icon name="chevron-down" size={16} />
				</BaseSelect.Icon>
			</span>
			<BaseSelect.Portal>
				<BaseSelect.Positioner sideOffset={4} alignItemWithTrigger={false}>
					<BaseSelect.Popup className="av-select-popup">
						<BaseSelect.List>
							{options.map((option) => (
								<BaseSelect.Item
									key={option.value}
									value={option.value}
									label={option.label}
									disabled={option.disabled}
									className="av-select-item"
								>
									<BaseSelect.ItemText className="av-select-item__text">
										{option.label}
									</BaseSelect.ItemText>
									<BaseSelect.ItemIndicator className="av-select-item__check">
										<Icon name="check" size={14} />
									</BaseSelect.ItemIndicator>
								</BaseSelect.Item>
							))}
						</BaseSelect.List>
					</BaseSelect.Popup>
				</BaseSelect.Positioner>
			</BaseSelect.Portal>
		</BaseSelect.Root>
	);
}
