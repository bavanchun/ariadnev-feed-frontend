import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BentoGrid } from "#/components/bento/bento-grid";
import {
	type Catalogue,
	type Columns,
	isSingleColumn,
	type Layout,
	toColumns,
} from "#/components/bento/model";
import { homeCatalogue } from "#/features/home/catalogue";
import { presetIds, presets } from "#/features/home/presets";

// The server has no window width, so the board it renders must carry everything the stylesheet
// needs to lay it out at any width: the container frame, each tile's width in 12, 8 and 4
// columns and its rows, and whether the phone grid fits its content. Without that the page
// changes height when the browser reads the width after hydration.

const noop = () => undefined;
function render(
	layout: Layout,
	fitSingleColumn = true,
	catalogue: Catalogue = homeCatalogue,
): string {
	return renderToString(
		createElement(BentoGrid, {
			catalogue,
			layout,
			editing: false,
			text: {
				board: "Board",
				move: "Move",
				resize: "Resize",
				remove: "Remove",
				instructions: "",
				pickedUp: () => "",
				movedTo: () => "",
				dropped: () => "",
				cancelled: () => "",
				resized: () => "",
			},
			tileName: (id: string) => id,
			renderTile: () => null,
			onChange: noop,
			onRemove: noop,
			announce: noop,
			fitSingleColumn,
		}),
	);
}

const tag = (html: string, id: string) =>
	html.match(new RegExp(`<section[^>]*data-id="${id}"[^>]*>`))?.[0] ?? "";

describe("the board's server markup", () => {
	it("sits in the container the stylesheet picks columns from", () => {
		const html = render(presets.full);
		expect(html).toContain('class="bento-frame"');
		expect(html).toMatch(/<section[^>]*class="bento[ "]/);
	});

	it("leaves the columns and placement to the stylesheet until the width is read", () => {
		const html = render(presets.full);
		expect(html).not.toContain("grid-template-columns");
		expect(html).not.toMatch(/grid-column:/);
		expect(html).not.toMatch(/grid-row:/);
	});

	for (const id of presetIds) {
		it(`gives every tile of the ${id} preset its span in each column count and its rows`, () => {
			const layout = presets[id];
			const html = render(layout);
			for (const tile of toColumns(layout, homeCatalogue, 12)) {
				const markup = tag(html, tile.id);
				for (const columns of [12, 8, 4] as Columns[]) {
					const span = toColumns(layout, homeCatalogue, columns).find(
						(entry) => entry.id === tile.id,
					)?.w;
					expect(markup).toContain(`--span-${columns}:${span}`);
				}
				expect(markup).toContain(`--rows:${tile.h}`);
			}
		});

		it(`marks the ${id} preset single on the phone only where the model says so`, () => {
			const html = render(presets[id]);
			const single = isSingleColumn(presets[id], homeCatalogue, 4);
			expect(/<section[^>]*class="[^"]*is-single-phone/.test(html)).toBe(
				single,
			);
		});
	}

	it("does not mark the board single on the phone when a tile may sit at half width", () => {
		const catalogue = [
			{ id: "half", w: 6, h: 2, minW: 3, minH: 2, phoneMinW: 2 as const },
		];
		const layout = [{ id: "half", w: 4, h: 2 }];
		expect(isSingleColumn(layout, catalogue, 4)).toBe(false);
		const html = render(layout, true, catalogue);
		expect(html).not.toContain("is-single-phone");
		expect(tag(html, "half")).toContain("--span-4:2");
	});

	it("never marks the board single when it is not asked to fit its content", () => {
		const html = render(presets.full, false);
		expect(html).not.toContain("is-single-phone");
	});
});
