import { Field } from "@base-ui/react/field";
import { type ReactNode, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { IconButton } from "#/components/ui/actions/icon-button";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import type { InputProps } from "./input";
import "./inputs.css";

export type SearchInputProps = Omit<InputProps, "type" | "mono" | "size"> & {
	/** A shortcut hint, such as a `kbd`, shown at the right while the field is empty. */
	kbd?: ReactNode;
	onClear?: () => void;
};

/**
 * A search field: a leading magnifier, and a clear button once there is text. The button's
 * label comes from the `ui-inputs` messages.
 */
export function SearchInput({
	kbd,
	onClear,
	className,
	value,
	defaultValue,
	onChange,
	...props
}: SearchInputProps) {
	const ref = useRef<HTMLInputElement>(null);
	const [inner, setInner] = useState(String(defaultValue ?? ""));
	const text = value !== undefined ? String(value) : inner;

	const clear = () => {
		const input = ref.current;
		if (!input) return;
		// Fire the same events a user's edit would, so controlled and uncontrolled parents agree.
		const setter = Object.getOwnPropertyDescriptor(
			HTMLInputElement.prototype,
			"value",
		)?.set;
		setter?.call(input, "");
		input.dispatchEvent(new Event("input", { bubbles: true }));
		input.focus();
		onClear?.();
	};

	const hasEnd = text.length > 0 || kbd;
	return (
		<span className={cn("av-input-wrap", hasEnd && "av-input-wrap--end")}>
			<Icon name="search" size={16} className="av-input-wrap__lead" />
			<Field.Control
				{...(props as object)}
				ref={ref}
				type="search"
				value={value}
				defaultValue={defaultValue}
				onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
					setInner(event.currentTarget.value);
					onChange?.(event);
				}}
				className={cn("av-input", className)}
			/>
			{hasEnd ? (
				<span className="av-input-wrap__end">
					{text.length > 0 ? (
						<IconButton
							icon="x"
							label={m.ui_inputs_search_clear()}
							size="sm"
							onClick={clear}
						/>
					) : (
						kbd
					)}
				</span>
			) : null}
		</span>
	);
}
