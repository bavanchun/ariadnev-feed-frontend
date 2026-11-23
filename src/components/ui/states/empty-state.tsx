import type { ReactNode } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import "../display/display.css";

export type StateSize = "page" | "tile";

type EmptyStateProps = {
	icon?: IconName;
	title: string;
	text?: string;
	/** The primary and secondary actions, as buttons or links. */
	actions?: ReactNode;
	/** `page` fills a screen or a card; `tile` is for a small panel. */
	size?: StateSize;
	headingLevel?: "h2" | "h3" | "h4";
	className?: string;
};

/** What a screen shows when there is nothing to list yet: an icon, a title, a line and actions. */
export function EmptyState({
	icon,
	title,
	text,
	actions,
	size = "page",
	headingLevel: Heading = "h3",
	className,
}: EmptyStateProps) {
	return (
		<div className={cn("empty", size === "tile" && "empty--tile", className)}>
			{icon ? (
				<span className="empty__icon">
					<Icon name={icon} size={28} />
				</span>
			) : null}
			<Heading className="empty__title">{title}</Heading>
			{text ? <p className="empty__text">{text}</p> : null}
			{actions ? <div className="empty__actions">{actions}</div> : null}
		</div>
	);
}
