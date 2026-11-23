import type { ReactNode } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import { type ColourIndex, colourClass } from "./colour-policy";
import "./display.css";

export type BadgeTone = "brand" | "pos" | "neg" | "warn" | "info" | "outline";

type BadgeProps = {
	/** A named tone, or a data-palette index for a category. Without one the badge is neutral. */
	tone?: BadgeTone | ColourIndex;
	dot?: boolean;
	icon?: IconName;
	className?: string;
	children: ReactNode;
};

/** A short label: neutral by default, tinted by status tone or by one data colour. */
export function Badge({ tone, dot, icon, className, children }: BadgeProps) {
	const toneClass =
		tone === undefined
			? undefined
			: typeof tone === "number"
				? colourClass(tone)
				: `badge--${tone}`;
	return (
		<span className={cn("badge", toneClass, dot && "badge--dot", className)}>
			{icon ? <Icon name={icon} size={12} /> : null}
			{children}
		</span>
	);
}

/** A small round figure, such as an unread count. */
export function Count({ children }: { children: ReactNode }) {
	return <span className="count">{children}</span>;
}
