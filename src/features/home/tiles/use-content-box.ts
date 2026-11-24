import { type RefObject, useEffect, useRef, useState } from "react";
import type { TileSize } from "#/components/bento/bento-types";
import { measureGrid } from "#/components/bento/use-grid-columns";
import { useIsomorphicLayoutEffect } from "#/components/charts/use-isomorphic-layout-effect";

/** The room a tile body has: its content area, and the tile body it sits in. */
export type ContentBox = { w: number; h: number; bodyW: number };

/**
 * Measures the tile's content area, which bodies use to decide what to show: columns appear as
 * the width allows and rows are counted by the height.
 *
 * The height is the one the tile's rows give it, worked out from the grid's row size and the
 * tile's own chrome, never read back from what the content has grown to. Content that makes a
 * row taller would otherwise make the next measure taller still, and a tile would stretch until
 * it hit its limit. The box is measured again when the tile's span, the column count or edit
 * mode changes, and when its width changes; a change of height alone does not count.
 */
export function useContentBox(
	size: TileSize,
): [RefObject<HTMLDivElement | null>, ContentBox | null] {
	const ref = useRef<HTMLDivElement>(null);
	const [box, setBox] = useState<ContentBox | null>(null);
	const { single, w: columnsSpan, h: rows, columns, editing } = size;
	useIsomorphicLayoutEffect(() => {
		const content = ref.current;
		if (!content) return;
		const read = () => {
			const grid = content.closest<HTMLElement>(".bento");
			const tile = content.closest<HTMLElement>(".tile");
			const outer = content.closest<HTMLElement>(".bento-tile");
			let h = content.clientHeight;
			if (grid && tile && outer) {
				const metrics = measureGrid(grid, columns);
				const area = Math.round(rows * metrics.row + (rows - 1) * metrics.gap);
				const chrome = tile.offsetHeight - content.offsetHeight;
				// A tile on the one-column grid is sized by its content, so its rows' height is
				// all there is; elsewhere the tile's own border takes two pixels of the area.
				const style = getComputedStyle(outer);
				const border = single
					? 0
					: Number.parseFloat(style.borderTopWidth) +
						Number.parseFloat(style.borderBottomWidth);
				h = area - border - chrome;
			}
			const next = {
				w: content.clientWidth,
				h,
				bodyW:
					content.closest(".bento-body")?.clientWidth ?? content.clientWidth,
			};
			setBox((prev) =>
				prev &&
				prev.w === next.w &&
				prev.h === next.h &&
				prev.bodyW === next.bodyW
					? prev
					: next,
			);
		};
		read();
		let width = content.clientWidth;
		const observer = new ResizeObserver(() => {
			if (content.clientWidth === width) return;
			width = content.clientWidth;
			read();
		});
		observer.observe(content);
		return () => observer.disconnect();
	}, [single, columnsSpan, rows, columns, editing]);

	// A second measure once the tile's own content and its neighbours' are drawn. Neighbouring
	// tiles can have made the shared rows taller, and the tile is then taller than its first
	// measure said. The tile's own content is taken out of the measure, so what it draws never
	// feeds back into its own height. Tiles settle in layout order in one frame, and a tile
	// that settled is not measured again until its span, the columns or edit mode change.
	const generation = `${single}|${columnsSpan}|${rows}|${columns}|${editing}`;
	const settledFor = useRef("");
	const measured = box !== null;
	// biome-ignore lint/correctness/useExhaustiveDependencies: `single` is left out of the deps because `generation` already contains it, and `ref` and `setBox` are stable, so none can go stale.
	useEffect(() => {
		const content = ref.current;
		if (!measured || single || !content || settledFor.current === generation) {
			return;
		}
		settledFor.current = generation;
		const frame = requestAnimationFrame(() => {
			content.classList.add("is-measuring");
			const h = content.clientHeight;
			content.classList.remove("is-measuring");
			setBox((prev) => (prev && prev.h !== h ? { ...prev, h } : prev));
		});
		return () => cancelAnimationFrame(frame);
	}, [measured, generation]);
	return [ref, box];
}

/** How many rows of `rowHeight` fit in `height`, within `min` and `max`. */
export function rowsThatFit(
	height: number,
	rowHeight: number,
	min = 1,
	max = 99,
) {
	return Math.max(min, Math.min(max, Math.floor((height + 1) / rowHeight)));
}
