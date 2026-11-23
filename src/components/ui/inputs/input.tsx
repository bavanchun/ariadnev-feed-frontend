import { Input as BaseInput } from "@base-ui/react/input";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "#/lib/cn";
import "./inputs.css";

export type InputProps = Omit<ComponentPropsWithRef<"input">, "size"> & {
	size?: "sm" | "md" | "lg";
	/** Repository names, keys and other data are set in the mono face. */
	mono?: boolean;
};

export function Input({ size = "md", mono, className, ...props }: InputProps) {
	return (
		<BaseInput
			{...props}
			className={cn(
				"av-input",
				size === "sm" && "av-input--sm",
				size === "lg" && "av-input--lg",
				mono && "av-input--mono",
				className,
			)}
		/>
	);
}

/** An input with a trailing control, such as a copy button, inside its right edge. */
export function InputWithEnd({
	end,
	...props
}: InputProps & { end: ReactNode }) {
	return (
		<span className="av-input-wrap av-input-wrap--end">
			<Input {...props} />
			<span className="av-input-wrap__end">{end}</span>
		</span>
	);
}
