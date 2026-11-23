import { Field } from "@base-ui/react/field";
import { type ReactNode, useId } from "react";
import { cn } from "#/lib/cn";
import "./inputs.css";

/**
 * The clickable row of a switch, checkbox or radio: the control and its text inside one
 * label that Base UI ties to the control, so a click on the text toggles it. The control is
 * a span, which a label cannot name, and Base UI links the two only after the page has
 * hydrated; so the text carries an id that the control names itself by, which puts the name
 * in the server HTML as well.
 */
export function CheckField({
	label,
	help,
	disabled,
	className,
	children,
}: {
	label: string;
	help?: string;
	disabled?: boolean;
	className?: string;
	/** The control; it takes the id of the text that names it. */
	children: (labelledBy: string) => ReactNode;
}) {
	const textId = useId();
	return (
		<Field.Root disabled={disabled} className="av-check-root">
			<Field.Label
				className={cn("av-check", className)}
				data-disabled={disabled ? "" : undefined}
			>
				{children(textId)}
				<span className="av-check__text" id={textId}>
					<span className="av-check__label">{label}</span>
					{help ? <span className="av-check__help">{help}</span> : null}
				</span>
			</Field.Label>
		</Field.Root>
	);
}
