import { describe, expect, it } from "vitest";
import {
	addTile,
	type Catalogue,
	clampSpanWidth,
	columnsForWidth,
	hiddenIds,
	isSingleColumn,
	MAX_H,
	migrateStoredLayout,
	moveTile,
	neighbourTowards,
	placeTiles,
	removeTile,
	resizeTile,
	sameLayout,
	sanitizeLayout,
	snapResize,
	spanFor,
	stepSpan,
	toColumns,
	toTwelve,
} from "#/components/bento/model";

const catalogue: Catalogue = [
	{ id: "a", w: 4, h: 2, minW: 3, minH: 2 },
	{ id: "b", w: 8, h: 4, minW: 4, minH: 3 },
	{ id: "c", w: 6, h: 2, minW: 3, minH: 2, phoneMinW: 2 },
	{ id: "d", w: 4, h: 2, minW: 3, minH: 2 },
];
const entry = (id: string) => {
	const found = catalogue.find((e) => e.id === id);
	if (!found) throw new Error(id);
	return found;
};

describe("columns", () => {
	it("follow the container width at 900 and 560 px", () => {
		expect(columnsForWidth(1200)).toBe(12);
		expect(columnsForWidth(900)).toBe(12);
		expect(columnsForWidth(899)).toBe(8);
		expect(columnsForWidth(560)).toBe(8);
		expect(columnsForWidth(559)).toBe(4);
	});

	it("map a 12-column layout to 8 columns by proportion, within the tile's minimum", () => {
		const tiles = toColumns(
			[
				{ id: "a", w: 4, h: 2 },
				{ id: "b", w: 8, h: 4 },
			],
			catalogue,
			8,
		);
		expect(tiles.map((t) => t.w)).toEqual([3, 5]);
	});

	it("give a phone tile the full row unless the catalogue allows half width", () => {
		const tiles = toColumns(
			[
				{ id: "a", w: 4, h: 2 },
				{ id: "c", w: 6, h: 2 },
				{ id: "c", w: 12, h: 2 },
			],
			catalogue,
			4,
		);
		expect(tiles.map((t) => t.w)).toEqual([4, 2, 4]);
	});

	it("keep the stored width when a tile is taken to a narrower grid and back", () => {
		expect(toTwelve(2, 4)).toBe(6);
		expect(toTwelve(5, 8)).toBe(8);
		expect(toTwelve(7, 12)).toBe(7);
	});

	it("never give a tile more columns than the grid has", () => {
		expect(spanFor({ id: "b", w: 12, h: 4 }, entry("b"), 8).w).toBe(8);
	});

	it("reports a single column only when every tile spans the phone row", () => {
		const full = [{ id: "a", w: 12, h: 2 }];
		const half = [{ id: "c", w: 6, h: 2 }];
		expect(isSingleColumn(full, catalogue, 4)).toBe(true);
		expect(isSingleColumn(half, catalogue, 4)).toBe(false);
		expect(isSingleColumn(full, catalogue, 12)).toBe(false);
	});
});

describe("sanitizing and migrating", () => {
	it("drops unknown and repeated ids and clamps sizes", () => {
		const list = sanitizeLayout(
			[
				{ id: "a", w: 1, h: 1 },
				{ id: "ghost", w: 4, h: 2 },
				{ id: "a", w: 6, h: 2 },
				{ id: "b", w: 99, h: 99 },
				{ id: "c", w: Number.NaN, h: -3 },
			],
			catalogue,
		);
		expect(list).toEqual([
			{ id: "a", w: 3, h: 2 },
			{ id: "b", w: 12, h: MAX_H },
			{ id: "c", w: 6, h: 2 },
		]);
	});

	it("reads a stored array or an object holding one, and refuses anything else", () => {
		const stored = [{ id: "b", w: 8, h: 4 }];
		expect(migrateStoredLayout(stored, catalogue)).toEqual(stored);
		expect(migrateStoredLayout({ layout: stored }, catalogue)).toEqual(stored);
		expect(migrateStoredLayout("nope", catalogue)).toBeNull();
		expect(migrateStoredLayout(null, catalogue)).toBeNull();
		expect(
			migrateStoredLayout(
				[1, "x", { id: 5 }, { id: "a", w: "7", h: "3" }],
				catalogue,
			),
		).toEqual([{ id: "a", w: 7, h: 3 }]);
	});

	it("hides a catalogue tile that a stored layout does not list", () => {
		const layout =
			migrateStoredLayout([{ id: "a", w: 4, h: 2 }], catalogue) ?? [];
		expect(hiddenIds(layout, catalogue)).toEqual(["b", "c", "d"]);
	});
});

describe("edits", () => {
	const layout = [
		{ id: "a", w: 4, h: 2 },
		{ id: "b", w: 8, h: 4 },
		{ id: "c", w: 6, h: 2 },
	];

	it("adds a hidden tile at its default size and ignores a shown or unknown one", () => {
		expect(addTile(layout, catalogue, "d").at(-1)).toEqual({
			id: "d",
			w: 4,
			h: 2,
		});
		expect(addTile(layout, catalogue, "a")).toEqual(layout);
		expect(addTile(layout, catalogue, "ghost")).toEqual(layout);
	});

	it("removes and moves without touching the input", () => {
		expect(removeTile(layout, "b").map((t) => t.id)).toEqual(["a", "c"]);
		expect(moveTile(layout, "a", 2).map((t) => t.id)).toEqual(["b", "c", "a"]);
		expect(moveTile(layout, "a", 0)).toEqual(layout);
		expect(moveTile(layout, "a", 9)).toEqual(layout);
		expect(moveTile(layout, "ghost", 1)).toEqual(layout);
		expect(layout.map((t) => t.id)).toEqual(["a", "b", "c"]);
	});

	it("resizes in the grid's columns and stores 12-column units", () => {
		const next = resizeTile(layout, catalogue, "a", { w: 6, h: 3 }, 12);
		expect(next[0]).toEqual({ id: "a", w: 6, h: 3 });
		const narrow = resizeTile(layout, catalogue, "a", { w: 6, h: 3 }, 8);
		expect(narrow[0]).toEqual({ id: "a", w: 9, h: 3 });
	});

	it("keeps the stored width when only the rows change on a narrower grid", () => {
		const next = resizeTile(layout, catalogue, "a", { w: 3, h: 4 }, 8);
		expect(next[0]).toEqual({ id: "a", w: 4, h: 4 });
	});

	it("never shrinks below the minimum or grows past MAX_H", () => {
		expect(resizeTile(layout, catalogue, "b", { w: 1, h: 1 }, 12)[1]).toEqual({
			id: "b",
			w: 4,
			h: 3,
		});
		expect(resizeTile(layout, catalogue, "b", { w: 20, h: 20 }, 12)[1]).toEqual(
			{ id: "b", w: 12, h: MAX_H },
		);
	});

	it("compares layouts by id, order and size", () => {
		expect(sameLayout(layout, [...layout])).toBe(true);
		expect(sameLayout(layout, moveTile(layout, "a", 1))).toBe(false);
	});
});

describe("resize gestures", () => {
	it("snap a pointer drag to whole columns and rows within the limits", () => {
		const result = snapResize(
			{ w: 4, h: 2 },
			{ columns: 3, rows: 5 },
			entry("a"),
			12,
		);
		expect(result).toEqual({ w: 7, h: MAX_H });
		expect(
			snapResize({ w: 4, h: 2 }, { columns: -9, rows: -9 }, entry("a"), 12),
		).toEqual({ w: 3, h: 2 });
	});

	it("steps by one with an arrow key and two with Shift", () => {
		const span = { w: 5, h: 3 };
		expect(stepSpan(span, "ArrowRight", false, entry("b"), 12)).toEqual({
			w: 6,
			h: 3,
		});
		expect(stepSpan(span, "ArrowRight", true, entry("b"), 12)).toEqual({
			w: 7,
			h: 3,
		});
		expect(stepSpan(span, "ArrowDown", true, entry("b"), 12)).toEqual({
			w: 5,
			h: 5,
		});
		expect(stepSpan(span, "ArrowUp", true, entry("b"), 12)).toEqual({
			w: 5,
			h: 3,
		});
		expect(
			stepSpan({ w: 4, h: 3 }, "ArrowLeft", false, entry("b"), 12),
		).toEqual({ w: 4, h: 3 });
	});

	it("moves between half and full width on the phone grid, only where half is allowed", () => {
		expect(stepSpan({ w: 4, h: 2 }, "ArrowLeft", false, entry("c"), 4)).toEqual(
			{ w: 2, h: 2 },
		);
		expect(
			stepSpan({ w: 2, h: 2 }, "ArrowRight", false, entry("c"), 4),
		).toEqual({ w: 4, h: 2 });
		expect(stepSpan({ w: 4, h: 2 }, "ArrowLeft", false, entry("a"), 4)).toEqual(
			{ w: 4, h: 2 },
		);
		expect(clampSpanWidth(3, entry("c"), 4)).toBe(4);
	});
});

describe("placement and keyboard neighbours", () => {
	const tiles = toColumns(
		[
			{ id: "a", w: 4, h: 2 },
			{ id: "b", w: 8, h: 4 },
			{ id: "c", w: 6, h: 2 },
			{ id: "d", w: 4, h: 2 },
		],
		catalogue,
		12,
	);

	it("packs tiles into the first free spot, like the grid's dense row flow", () => {
		const placed = placeTiles(tiles, 12);
		expect(placed.map((p) => [p.id, p.column, p.row])).toEqual([
			["a", 0, 0],
			["b", 4, 0],
			["c", 0, 4],
			["d", 0, 2],
		]);
	});

	it("lets a later small tile fill a gap an earlier tall tile left", () => {
		const placed = placeTiles(
			toColumns(
				[
					{ id: "b", w: 8, h: 4 },
					{ id: "c", w: 6, h: 2 },
					{ id: "a", w: 4, h: 2 },
				],
				catalogue,
				12,
			),
			12,
		);
		expect(placed.find((p) => p.id === "a")).toMatchObject({
			column: 8,
			row: 0,
		});
	});

	it("finds the neighbour in each direction and none at an edge", () => {
		const placed = placeTiles(tiles, 12);
		expect(neighbourTowards(placed, "a", "right")).toBe("b");
		expect(neighbourTowards(placed, "a", "down")).toBe("d");
		expect(neighbourTowards(placed, "b", "left")).toBe("a");
		expect(neighbourTowards(placed, "c", "up")).toBe("d");
		expect(neighbourTowards(placed, "d", "up")).toBe("a");
		expect(neighbourTowards(placed, "a", "left")).toBeNull();
		expect(neighbourTowards(placed, "a", "up")).toBeNull();
		expect(neighbourTowards(placed, "ghost", "up")).toBeNull();
	});
});
