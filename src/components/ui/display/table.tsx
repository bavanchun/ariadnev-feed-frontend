import type { ReactNode } from "react";
import { Icon } from "#/components/icon/icon";
import { cn } from "#/lib/cn";
import "./display.css";

type TableProps = {
	/** Names the table for assistive technology and the scroll region. */
	caption: string;
	/** Cap the height so the header sticks while the body scrolls. */
	scroll?: boolean;
	compact?: boolean;
	className?: string;
	children: ReactNode;
};

/**
 * A semantic table in a scroll container. The container takes focus so a keyboard user can
 * scroll sideways on a phone, and the header sticks while the body scrolls.
 */
export function Table({
	caption,
	scroll,
	compact,
	className,
	children,
}: TableProps) {
	return (
		<section
			className={cn("table-wrap", scroll && "table-wrap--scroll", className)}
			aria-label={caption}
			// biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be reachable by keyboard.
			tabIndex={0}
		>
			<table className={cn("table", compact && "table--compact")}>
				<caption className="sr-only">{caption}</caption>
				{children}
			</table>
		</section>
	);
}

type CellProps = {
	numeric?: boolean;
	shrink?: boolean;
	className?: string;
	children?: ReactNode;
};

export function Td({ numeric, shrink, className, children }: CellProps) {
	return (
		<td className={cn(numeric && "num", shrink && "col-shrink", className)}>
			{children}
		</td>
	);
}

export type SortDirection = "ascending" | "descending" | "none";

/** A column heading; with `onSort` it is a button that carries `aria-sort`. */
export function Th({
	numeric,
	shrink,
	sort,
	onSort,
	className,
	children,
}: CellProps & { sort?: SortDirection; onSort?: () => void }) {
	const icon =
		sort === "ascending"
			? "arrow-up"
			: sort === "descending"
				? "arrow-down"
				: "chevrons-up-down";
	return (
		<th
			scope="col"
			className={cn(numeric && "num", shrink && "col-shrink", className)}
			aria-sort={onSort ? (sort ?? "none") : undefined}
		>
			{onSort ? (
				<button type="button" className="th-sort" onClick={onSort}>
					{children}
					<Icon name={icon} size={13} />
				</button>
			) : (
				children
			)}
		</th>
	);
}
