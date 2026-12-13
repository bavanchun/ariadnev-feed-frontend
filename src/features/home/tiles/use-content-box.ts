import { type RefObject, useRef, useState } from "react";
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
 *
 * Every such measure is followed by a second one one frame later. The first cannot know that a
 * tile whose chrome is taller than its rows (edit mode) grows past them, nor that neighbouring
 * tiles have made the shared rows taller. The second takes the tile's own content out of the
 * measure, so what it draws never feeds back into its own height, and reads the room the tile
 * really has. Because it follows each measure and not each layout, a tile that goes through
 * another column count and back, or is resized within one, ends on the same height as one drawn
 * fresh.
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
		let frame = 0;
		const settle = () => {
			content.classList.add("is-measuring");
			const h = content.clientHeight;
			content.classList.remove("is-measuring");
			setBox((prev) => (prev && prev.h !== h ? { ...prev, h } : prev));
		};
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
			// A tile on the one-column grid takes its content's height, so there is nothing
			// to settle; the next measure replaces a settle that has not run yet.
			cancelAnimationFrame(frame);
			if (!single) frame = requestAnimationFrame(settle);
		};
		read();
		let width = content.clientWidth;
		const observer = new ResizeObserver(() => {
			if (content.clientWidth === width) return;
			width = content.clientWidth;
			read();
		});
		observer.observe(content);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [single, columnsSpan, rows, columns, editing]);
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

/**
 * The height of a tile's content area on `rows` grid rows at the reference size, a 16px root:
 * rows of 5.5rem with the 12px gap between them, less the tile's chrome (16px of padding at the
 * top and bottom, the 28px heading and the 12px gap under it). The server has no layout to
 * measure, so it draws a tile's rows for this height.
 */
export function nominalContentHeight(rows: number) {
	return rows * 88 + (rows - 1) * 12 - 72;
}
