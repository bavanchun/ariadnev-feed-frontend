// The bento layout model: pure functions over ordered tiles. A layout is stored in 12-column
// units so it survives narrower screens; the grid maps it to 12, 8 or 4 columns when it draws.

/** The tallest a tile may be, in rows. */
export const MAX_H = 6;
export const FULL_COLUMNS = 12;

export type Columns = 4 | 8 | 12;

/** One tile of a layout: its id and its size in 12-column units and rows. */
export type LayoutTile = { id: string; w: number; h: number };
export type Layout = readonly LayoutTile[];

/** What the grid knows about a tile kind: its default size and the smallest it may shrink to. */
export type CatalogueEntry = {
	id: string;
	w: number;
	h: number;
	minW: number;
	minH: number;
	/** Set to 2 where the tile may sit at half width on the 4-column phone grid. */
	phoneMinW?: 2;
};

export type Catalogue = readonly CatalogueEntry[];

/** A tile's size in the columns the grid currently has. */
export type Span = { w: number; h: number };

const clamp = (value: number, min: number, max: number) =>
	Math.max(min, Math.min(max, value));

function entryOf(catalogue: Catalogue, id: string) {
	return catalogue.find((entry) => entry.id === id);
}

/** The column count for a container width: 12 from 900 px, 8 from 560 px, otherwise 4. */
export function columnsForWidth(width: number): Columns {
	if (width < 560) return 4;
	if (width < 900) return 8;
	return 12;
}

/** The smallest width a tile may have in `columns` columns. */
export function minSpanWidth(entry: CatalogueEntry, columns: Columns): number {
	if (columns <= 4) return Math.min(columns, entry.phoneMinW ?? columns);
	return Math.min(entry.minW, columns);
}

/** On the 4-column phone grid a tile is half width or full width. */
function snapPhone(width: number, columns: Columns): number {
	return width <= columns / 2 ? columns / 2 : columns;
}

/** A tile's span in `columns` columns, from its stored 12-column size. */
export function spanFor(
	tile: LayoutTile,
	entry: CatalogueEntry,
	columns: Columns,
): Span {
	if (columns === FULL_COLUMNS) {
		return { w: Math.min(tile.w, columns), h: tile.h };
	}
	let w = Math.round((tile.w * columns) / FULL_COLUMNS);
	if (columns <= 4) w = snapPhone(w, columns);
	w = Math.max(minSpanWidth(entry, columns), w);
	return { w: Math.min(w, columns), h: tile.h };
}

/** A width in `columns` columns, back in 12-column units. */
export function toTwelve(width: number, columns: Columns): number {
	if (columns === FULL_COLUMNS) return width;
	return clamp(Math.round((width * FULL_COLUMNS) / columns), 1, FULL_COLUMNS);
}

/** Every tile of `layout` as a span in `columns` columns. */
export function toColumns(
	layout: Layout,
	catalogue: Catalogue,
	columns: Columns,
): (LayoutTile & Span)[] {
	return layout.flatMap((tile) => {
		const entry = entryOf(catalogue, tile.id);
		return entry ? [{ ...tile, ...spanFor(tile, entry, columns) }] : [];
	});
}

/** True when every tile takes the whole row, which is when the phone grid fits its content. */
export function isSingleColumn(
	layout: Layout,
	catalogue: Catalogue,
	columns: Columns,
): boolean {
	return (
		columns <= 4 &&
		toColumns(layout, catalogue, columns).every((tile) => tile.w >= columns)
	);
}

/** A copy of a tile's size within the catalogue's limits. */
function clampTile(tile: LayoutTile, entry: CatalogueEntry): LayoutTile {
	const w = Math.round(Number(tile.w)) || entry.w;
	const h = Math.round(Number(tile.h)) || entry.h;
	return {
		id: tile.id,
		w: clamp(w, entry.minW, FULL_COLUMNS),
		h: clamp(h, entry.minH, MAX_H),
	};
}

/** Drops unknown and repeated ids and brings every size within its limits. */
export function sanitizeLayout(
	list: Layout,
	catalogue: Catalogue,
): LayoutTile[] {
	const seen = new Set<string>();
	const out: LayoutTile[] = [];
	for (const tile of list) {
		const entry = tile ? entryOf(catalogue, tile.id) : undefined;
		if (!entry || seen.has(tile.id)) continue;
		seen.add(tile.id);
		out.push(clampTile(tile, entry));
	}
	return out;
}

/** The layout a stored value stands for, or null when it holds nothing usable. */
export function migrateStoredLayout(
	raw: unknown,
	catalogue: Catalogue,
): LayoutTile[] | null {
	const list = Array.isArray(raw)
		? raw
		: raw &&
				typeof raw === "object" &&
				Array.isArray((raw as { layout?: unknown }).layout)
			? (raw as { layout: unknown[] }).layout
			: null;
	if (!list) return null;
	const tiles = list.flatMap((item): LayoutTile[] => {
		if (!item || typeof item !== "object") return [];
		const { id, w, h } = item as Record<string, unknown>;
		return typeof id === "string" ? [{ id, w: Number(w), h: Number(h) }] : [];
	});
	return sanitizeLayout(tiles, catalogue);
}

/** The catalogue ids that are not in the layout, in catalogue order: the tiles that are hidden. */
export function hiddenIds(layout: Layout, catalogue: Catalogue): string[] {
	const shown = new Set(layout.map((tile) => tile.id));
	return catalogue
		.filter((entry) => !shown.has(entry.id))
		.map((entry) => entry.id);
}

/** The layout with `id` appended at its default size; unchanged when it is already there. */
export function addTile(
	layout: Layout,
	catalogue: Catalogue,
	id: string,
): LayoutTile[] {
	const entry = entryOf(catalogue, id);
	if (!entry || layout.some((tile) => tile.id === id)) return [...layout];
	return [...layout, { id, w: entry.w, h: entry.h }];
}

export function removeTile(layout: Layout, id: string): LayoutTile[] {
	return layout.filter((tile) => tile.id !== id);
}

/** The layout with `id` moved to position `to`; unchanged for an unknown id or a no-op. */
export function moveTile(layout: Layout, id: string, to: number): LayoutTile[] {
	const from = layout.findIndex((tile) => tile.id === id);
	if (from < 0 || to < 0 || to >= layout.length || to === from) {
		return [...layout];
	}
	const next = [...layout];
	const [item] = next.splice(from, 1);
	if (item) next.splice(to, 0, item);
	return next;
}

/** The layout with `id` set to a span measured in `columns` columns, within its limits. */
export function resizeTile(
	layout: Layout,
	catalogue: Catalogue,
	id: string,
	span: Span,
	columns: Columns,
): LayoutTile[] {
	const entry = entryOf(catalogue, id);
	if (!entry) return [...layout];
	return layout.map((tile) => {
		if (tile.id !== id) return tile;
		const w = clampSpanWidth(span.w, entry, columns);
		const current = spanFor(tile, entry, columns);
		return {
			id,
			// Keep the stored width when the visible span does not change, so a row-only
			// resize on a narrow grid never rounds the 12-column width.
			w: w === current.w ? tile.w : toTwelve(w, columns),
			h: clamp(Math.round(span.h), entry.minH, MAX_H),
		};
	});
}

/** A width within the tile's limits in `columns` columns; on the phone grid half or full. */
export function clampSpanWidth(
	width: number,
	entry: CatalogueEntry,
	columns: Columns,
): number {
	const w = clamp(Math.round(width), minSpanWidth(entry, columns), columns);
	return columns <= 4
		? Math.max(minSpanWidth(entry, columns), snapPhone(w, columns))
		: w;
}

/** The span a pointer drag ends on: whole columns and rows from where it started. */
export function snapResize(
	start: Span,
	delta: { columns: number; rows: number },
	entry: CatalogueEntry,
	columns: Columns,
): Span {
	return {
		w: clampSpanWidth(start.w + delta.columns, entry, columns),
		h: clamp(start.h + delta.rows, entry.minH, MAX_H),
	};
}

export type ResizeKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

/**
 * The span after an arrow key on the resize handle: one column or row, two with Shift. On the
 * phone grid one press moves between half and full width.
 */
export function stepSpan(
	span: Span,
	key: ResizeKey,
	shift: boolean,
	entry: CatalogueEntry,
	columns: Columns,
): Span {
	const amount = shift ? 2 : 1;
	const columnStep = columns <= 4 ? columns / 2 : amount;
	switch (key) {
		case "ArrowRight":
			return {
				w: clampSpanWidth(span.w + columnStep, entry, columns),
				h: span.h,
			};
		case "ArrowLeft":
			return {
				w: clampSpanWidth(span.w - columnStep, entry, columns),
				h: span.h,
			};
		case "ArrowDown":
			return { w: span.w, h: clamp(span.h + amount, entry.minH, MAX_H) };
		case "ArrowUp":
			return { w: span.w, h: clamp(span.h - amount, entry.minH, MAX_H) };
	}
}

export type Placement = {
	id: string;
	column: number;
	row: number;
	w: number;
	h: number;
};

/**
 * Where each tile lands in a grid that flows by rows and packs densely (the grid's own
 * `row dense` rule): the first free spot, scanning from the top left, for every tile in order.
 * Columns and rows count from 0.
 */
export function placeTiles(
	tiles: readonly (LayoutTile & Span)[],
	columns: Columns,
): Placement[] {
	const taken = new Set<string>();
	const free = (column: number, row: number, w: number, h: number) => {
		for (let r = row; r < row + h; r++) {
			for (let c = column; c < column + w; c++) {
				if (taken.has(`${c}:${r}`)) return false;
			}
		}
		return true;
	};
	return tiles.map((tile) => {
		const w = Math.min(tile.w, columns);
		for (let row = 0; ; row++) {
			for (let column = 0; column + w <= columns; column++) {
				if (!free(column, row, w, tile.h)) continue;
				for (let r = row; r < row + tile.h; r++) {
					for (let c = column; c < column + w; c++) taken.add(`${c}:${r}`);
				}
				return { id: tile.id, column, row, w, h: tile.h };
			}
		}
	});
}

export type Direction = "left" | "right" | "up" | "down";

/**
 * The tile a keyboard move towards `direction` should land on: the nearest tile whose centre
 * lies that way, preferring the one most in line with the moving tile. Null at the edge.
 */
export function neighbourTowards(
	placements: readonly Placement[],
	id: string,
	direction: Direction,
): string | null {
	const from = placements.find((p) => p.id === id);
	if (!from) return null;
	const centre = (p: Placement) => ({
		x: p.column + p.w / 2,
		y: p.row + p.h / 2,
	});
	const origin = centre(from);
	let best: { id: string; score: number } | null = null;
	for (const other of placements) {
		if (other.id === id) continue;
		const c = centre(other);
		const dx = c.x - origin.x;
		const dy = c.y - origin.y;
		const along =
			direction === "left"
				? -dx
				: direction === "right"
					? dx
					: direction === "up"
						? -dy
						: dy;
		if (along <= 0) continue;
		const across =
			direction === "left" || direction === "right"
				? Math.abs(dy)
				: Math.abs(dx);
		const score = along + across * 2;
		if (!best || score < best.score) best = { id: other.id, score };
	}
	return best?.id ?? null;
}

/** True when two layouts hold the same tiles in the same order and sizes. */
export function sameLayout(a: Layout, b: Layout): boolean {
	return (
		a.length === b.length &&
		a.every((tile, i) => {
			const other = b[i];
			return (
				other &&
				tile.id === other.id &&
				tile.w === other.w &&
				tile.h === other.h
			);
		})
	);
}
