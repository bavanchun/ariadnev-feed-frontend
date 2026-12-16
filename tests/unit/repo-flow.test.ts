import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { OverlayProvider } from "#/components/ui/overlays/overlay-provider";
import type { CompareRepoView } from "#/features/repos/compare-model";
import { CompareScreen } from "#/features/repos/compare-screen";
import {
	flowBars,
	growthPercentOf,
	knownDays,
	knownNetSum,
} from "#/features/repos/repo-model";

// The router's link needs a router to render in; here a plain anchor stands in for it.
vi.mock("#/app/app-link", () => ({
	AppLink: ({
		href,
		children,
		...props
	}: {
		href: string;
		children?: unknown;
	}) => createElement("a", { href, ...props }, children as never),
}));

describe("the daily flow", () => {
	it("draws new stars and unstars when every day has both", () => {
		const flow = flowBars([
			{ net: 8, added: 10, removed: 2 },
			{ net: 3, added: 3, removed: 0 },
		]);
		expect(flow.split).toBe(true);
		expect(flow.bars).toEqual([
			{ up: 10, down: 2 },
			{ up: 3, down: 0 },
		]);
		expect([flow.up, flow.down]).toEqual([10, 2]);
	});

	it("draws net bars up and down when the two are absent", () => {
		const flow = flowBars([{ net: 7 }, { net: -4 }, { net: 0 }]);
		expect(flow.split).toBe(false);
		expect(flow.bars).toEqual([
			{ up: 7, down: 0 },
			{ up: 0, down: 4 },
			{ up: 0, down: 0 },
		]);
		expect([flow.up, flow.down]).toEqual([7, 4]);
	});

	it("leaves no room below zero when no day lost stars", () => {
		expect(flowBars([{ net: 5 }, { net: 2 }]).down).toBe(0);
	});

	it("draws net bars when only some days can be split", () => {
		expect(flowBars([{ net: 1, added: 1, removed: 0 }, { net: 2 }]).split).toBe(
			false,
		);
	});
});

describe("the days a chart can draw", () => {
	const labels = ["d1", "d2", "d3", "d4"];

	it("starts at the first day with a snapshot", () => {
		expect(knownDays([[null, null, 5, 6]], labels)).toEqual({
			labels: ["d3", "d4"],
			series: [[5, 6]],
		});
	});

	it("shares one axis from the first day every repository has a figure", () => {
		expect(
			knownDays(
				[
					[1, 2, 3, 4],
					[null, null, 7, 8],
				],
				labels,
			),
		).toEqual({
			labels: ["d3", "d4"],
			series: [
				[3, 4],
				[7, 8],
			],
		});
	});

	it("leaves out a day that was missed rather than drawing a figure for it", () => {
		expect(knownDays([[1, null, 3, 4]], labels)).toEqual({
			labels: ["d1", "d3", "d4"],
			series: [[1, 3, 4]],
		});
	});
});

describe("the growth a gain stands for", () => {
	it("is the share of the stars at the start of the period", () => {
		expect(growthPercentOf(220, 20)).toBe(10);
	});

	it("is not shown below a hundred stars at the start, or without a gain", () => {
		expect(growthPercentOf(119, 20)).toBeNull();
		expect(growthPercentOf(120, 20)).toBe(20);
		expect(growthPercentOf(40, 40)).toBeNull();
		expect(growthPercentOf(500, null)).toBeNull();
	});
});

describe("a comparison with figures that are not measured yet", () => {
	const repo = (
		id: string,
		totals: (number | null)[],
		measured: boolean,
	): CompareRepoView => ({
		id,
		href: `/repos/${id}`,
		stars: 500,
		gains: { day: 1, week: 7, month: measured ? 30 : null },
		weekGrowth: measured ? 2 : null,
		weekRank: measured ? 3 : null,
		language: "Go",
		topics: [],
		totals,
	});
	const render = (repos: CompareRepoView[]) =>
		renderToString(
			createElement(
				OverlayProvider,
				null,
				createElement(CompareScreen, {
					view: {
						kind: "compare",
						repos,
						endsOn: "2026-12-14",
						ranked: 100,
						candidates: [],
					},
					onAdd: () => {},
					onRemove: () => {},
				}),
			),
		);

	it("shows a dash, and names no leader where only one has the figure", () => {
		const html = render([
			repo("a/old", [480, 490, 500], true),
			repo("b/new", [null, 499, 500], false),
		]);
		expect(html).toContain("—");
		// Stars, today and the week are known for both and tie, so both lead those three rows;
		// month, growth and rank are known for one only and lead nothing.
		expect(html.match(/class="num is-lead"/g)).toHaveLength(6);
		expect(html).toContain("chart__plot");
	});

	it("says why there are no lines when the histories share too few days", () => {
		const html = render([
			repo("a/old", [480, 490, 500], true),
			repo("b/new", [null, null, 500], false),
		]);
		expect(html).not.toContain("chart__plot");
		expect(html).toContain("ít nhất hai ngày");
	});

	it("leaves a gap, never a zero bar, on a day without a count", () => {
		const flow = flowBars([{ net: 3 }, { net: null }, { net: -2 }]);
		expect(flow.bars).toEqual([{ up: 3, down: 0 }, null, { up: 0, down: 2 }]);
		expect([flow.up, flow.down]).toEqual([3, 2]);
	});

	it("sums only the days that have a count", () => {
		expect(knownNetSum([{ net: 3 }, { net: null }, { net: -2 }])).toBe(1);
		expect(knownNetSum([{ net: null }, { net: null }])).toBeNull();
	});
});
