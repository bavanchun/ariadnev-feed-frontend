import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "#/lib/cn";
import { type ColourIndex, colourClass } from "./colour-policy";
import "./display.css";

type CardProps = {
	as?: ElementType;
	/** Surface tier: 1 is the base, 2 and 3 step lighter. */
	tier?: 1 | 2 | 3;
	pad?: boolean;
	/** Clip children to the rounded corners (a table or list that fills the card). */
	flush?: boolean;
	/** Hover and press feedback: the surface lifts a step and the card presses to 0.985. */
	interactive?: boolean;
	selected?: boolean;
	/** `tint` washes the surface in one data colour; `fill` paints it solid with `--on-fill` ink. */
	tone?: { kind: "tint" | "fill"; colour: ColourIndex };
	className?: string;
	children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<"div">, "className" | "children">;

/** A surface: the unit that pages, lists and bento grids are built from. */
export function Card({
	as: Tag = "div",
	tier = 1,
	pad,
	flush,
	interactive,
	selected,
	tone,
	className,
	children,
	...props
}: CardProps) {
	return (
		<Tag
			className={cn(
				"card",
				tier > 1 && `card--${tier}`,
				pad && "card--pad",
				flush && "card--flush",
				interactive && "card--interactive",
				selected && "card--selected",
				tone && [`card--${tone.kind}`, colourClass(tone.colour)],
				className,
			)}
			{...props}
		>
			{children}
		</Tag>
	);
}

/** A bento tile: a padded card that holds one figure. */
export function Tile(props: Omit<CardProps, "pad">) {
	return <Card pad {...props} />;
}

export function CardHeader({ children }: { children: ReactNode }) {
	return <div className="card__header">{children}</div>;
}
export function CardTitle({ children }: { children: ReactNode }) {
	return <span className="card__title">{children}</span>;
}
export function CardSubtitle({ children }: { children: ReactNode }) {
	return <span className="card__subtitle">{children}</span>;
}
export function CardBody({ children }: { children: ReactNode }) {
	return <div className="card__body">{children}</div>;
}
export function CardFooter({ children }: { children: ReactNode }) {
	return <div className="card__footer">{children}</div>;
}
