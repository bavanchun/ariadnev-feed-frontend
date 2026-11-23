import { Field } from "@base-ui/react/field";
import type { ReactNode } from "react";
import { cn } from "#/lib/cn";
import "./inputs.css";

/**
 * The clickable row of a switch, checkbox or radio: the control and its text inside one
 * label that Base UI ties to the control, so a click on the text toggles it and the text
 * names it.
 */
export function CheckField({
	disabled,
	className,
	children,
}: {
	disabled?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<Field.Root disabled={disabled} className="av-check-root">
			<Field.Label
				className={cn("av-check", className)}
				data-disabled={disabled ? "" : undefined}
			>
				{children}
			</Field.Label>
		</Field.Root>
	);
}
