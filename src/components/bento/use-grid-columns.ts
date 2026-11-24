import { type RefObject, useState } from "react";
import { useIsomorphicLayoutEffect } from "#/components/charts/use-isomorphic-layout-effect";
import { type Columns, columnsForWidth } from "./model";

/**
 * The column count the grid has at its current width, and whether the width has been read. The
 * server render has no width, so until it is read the columns are 12 and the stylesheet picks
 * the real count from the width the grid is drawn at (see `.bento-frame`).
 */
export function useGridColumns(
	ref: RefObject<HTMLElement | null>,
): [Columns, boolean] {
	const [state, setState] = useState<{ columns: Columns; measured: boolean }>({
		columns: 12,
		measured: false,
	});
	useIsomorphicLayoutEffect(() => {
		const element = ref.current;
		if (!element) return;
		const read = () => {
			const columns = columnsForWidth(element.clientWidth);
			setState((prev) =>
				prev.measured && prev.columns === columns
					? prev
					: { columns, measured: true },
			);
		};
		read();
		const observer = new ResizeObserver(read);
		observer.observe(element);
		return () => observer.disconnect();
	}, [ref]);
	return [state.columns, state.measured];
}

/** The pixel size of one grid column, one row and the gap, read from the rendered grid. */
export type GridMetrics = { column: number; row: number; gap: number };

export function measureGrid(
	element: HTMLElement,
	columns: number,
): GridMetrics {
	const style = getComputedStyle(element);
	const gap = Number.parseFloat(style.columnGap) || 0;
	// The row height is a length custom property (rem, px ...), so resolve it with a probe.
	const probe = document.createElement("div");
	probe.style.cssText =
		"position:absolute;visibility:hidden;pointer-events:none;width:0;height:var(--bento-row)";
	element.appendChild(probe);
	const row = probe.getBoundingClientRect().height;
	probe.remove();
	return {
		column: (element.clientWidth - gap * (columns - 1)) / columns,
		row,
		gap,
	};
}
