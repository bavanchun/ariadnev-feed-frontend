import type { ReactNode } from "react";

/**
 * One setting: its name and a line of help on the left, the control on the right. The label's id
 * lets the control name itself from it.
 */
export function AccRow({
	label,
	help,
	labelId,
	children,
}: {
	label: string;
	help: string;
	labelId: string;
	children: ReactNode;
}) {
	return (
		<div className="acc-row">
			<div className="acc-row__text">
				<span className="acc-row__label" id={labelId}>
					{label}
				</span>
				<span className="acc-row__help">{help}</span>
			</div>
			{children}
		</div>
	);
}
