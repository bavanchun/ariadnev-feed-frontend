import type { ReactNode } from "react";
import { Card } from "#/components/ui/display/card";
import { cn } from "#/lib/cn";

/**
 * One section of an account screen: a card with its title, an optional description and actions
 * in the head, and the body. The title is the section's heading and its landmark name.
 */
export function AccPanel({
	id,
	title,
	titleExtra,
	desc,
	actions,
	danger,
	children,
}: {
	id: string;
	title: ReactNode;
	/** Content set beside the title, such as a badge. */
	titleExtra?: ReactNode;
	desc?: ReactNode;
	actions?: ReactNode;
	danger?: boolean;
	children: ReactNode;
}) {
	return (
		<Card
			as="section"
			id={`acc-sec-${id}`}
			aria-labelledby={`acc-sec-${id}-h`}
			className={cn("acc-panel", danger && "acc-panel--danger")}
		>
			<div className="acc-panel__head">
				<div className="acc-panel__titles">
					<h2 className="acc-panel__title" id={`acc-sec-${id}-h`} tabIndex={-1}>
						{title}
						{titleExtra}
					</h2>
					{desc ? <p className="acc-panel__desc">{desc}</p> : null}
				</div>
				{actions ? <div className="acc-panel__actions">{actions}</div> : null}
			</div>
			<div className="acc-panel__body">{children}</div>
		</Card>
	);
}
