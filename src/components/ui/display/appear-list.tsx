import {
	Children,
	cloneElement,
	isValidElement,
	type ReactElement,
	type ReactNode,
	useRef,
} from "react";
import { cn } from "#/lib/cn";
import type { RowAppear } from "./list";
import { useMotionReduced } from "./use-reduced-motion";
import "./display.css";

const stagger = 0.03;
const staggered = 6;

/**
 * A list whose rows may be appended ("load more"). Rows that exist on the first render, which
 * includes everything the server sent, never animate. A row added later fades in and rises 8 px
 * over `--dur-3`, 30 ms after the one before it, and at most six rows are staggered.
 * Rows are `ListRow` elements with a stable `key`.
 */
export function AppearList({
	divided,
	className,
	children,
}: {
	divided?: boolean;
	className?: string;
	children: ReactNode;
}) {
	const reduced = useMotionReduced();
	const first = useRef<Set<string> | null>(null);
	const rows = Children.toArray(children).filter(isValidElement);
	if (first.current === null) {
		first.current = new Set(rows.map((row) => String(row.key)));
	}
	const known = first.current;
	let batch = 0;
	return (
		<ul className={cn("list", divided && "list--divided", className)}>
			{rows.map((row) => {
				const enter = !reduced && !known.has(String(row.key));
				const appear: RowAppear = {
					enter,
					delay: enter ? Math.min(batch++, staggered - 1) * stagger : 0,
				};
				return cloneElement(row as ReactElement<{ appear?: RowAppear }>, {
					appear,
				});
			})}
		</ul>
	);
}
