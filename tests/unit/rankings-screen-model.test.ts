import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OverlayProvider } from "#/components/ui/overlays/overlay-provider";
import {
	type PublishedRankings,
	type RankedRepoView,
	type RankingsView,
	rankedRows,
} from "#/features/rankings/model";
import { type RankingsSearch, resolveQuery } from "#/features/rankings/query";
import { RankingsScreen } from "#/features/rankings/rankings-screen";
import {
	getLocale,
	type Locale,
	overwriteGetLocale,
} from "#/i18n/paraglide/runtime.js";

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

const originalLocale = getLocale;
afterEach(() => overwriteGetLocale(originalLocale));

function repo(
	id: string,
	rank: number,
	gain: number,
	extra: Partial<RankedRepoView> = {},
): RankedRepoView {
	return {
		id,
		href: `/repos/${id}`,
		language: "Rust",
		description: "",
		stars: 1000,
		rank,
		previousRank: null,
		gains: { day: gain, week: gain, month: gain },
		growthPercent: 1,
		previousRanks: { day: null, week: null, month: null },
		trend: [null, 900, 1000],
		...extra,
	};
}

/** The source's order disagrees with the gains on purpose: the rank is the source's. */
const view: PublishedRankings = {
	kind: "rankings",
	state: "published",
	period: "day",
	repos: [
		repo("a/first", 1, 5, { growthPercent: null }),
		repo("b/second", 2, 50, { growthPercent: 3 }),
		repo("c/third", 3, 20, { growthPercent: 9 }),
	],
	eligibleCount: 1234,
	trackedCount: 5000,
	asOf: "2026-12-14",
	snapshotAt: "2026-12-15T00:00:00Z",
	updatedAt: "2026-12-15T01:00:00Z",
};

const ids = (search: RankingsSearch) =>
	rankedRows(view, resolveQuery(search)).map((row) => row.id);

const render = (shown: RankingsView) =>
	renderToString(
		createElement(
			OverlayProvider,
			null,
			createElement(RankingsScreen, {
				view: shown,
				query: resolveQuery({}),
				onQuery: () => {},
			}),
		),
	);

describe("the order of the rankings", () => {
	it("follows the rank the source gives, not a recount of the gains", () => {
		expect(ids({})).toEqual(["a/first", "b/second", "c/third"]);
		const html = render(view);
		const places = [...html.matchAll(/core-rankcell__n">(\d+)<\/span>/g)].map(
			(match) => match[1],
		);
		expect(places).toEqual(["1", "2", "3"]);
		expect(html.indexOf("a/")).toBeLessThan(html.indexOf("b/"));
	});

	it("sorts the loaded rows by the other columns", () => {
		expect(ids({ sort: "gained" })).toEqual(["b/second", "c/third", "a/first"]);
	});

	it("puts a repository without the sorted figure last in both directions", () => {
		expect(ids({ sort: "growth" })).toEqual(["c/third", "b/second", "a/first"]);
		expect(ids({ sort: "growth", dir: "asc" })).toEqual([
			"b/second",
			"c/third",
			"a/first",
		]);
	});
});

describe("figures the source may not have", () => {
	it("shows the net gain alone when unstars are absent", () => {
		const html = render(view);
		expect(html).toContain("+50");
		expect(html).not.toContain("core-split");
		expect(html).not.toContain("core-rdetail");
		expect(html).toContain("1.234");
	});

	it("offers the subtraction when unstars are known", () => {
		const html = render({
			...view,
			repos: [
				repo("a/first", 1, 5, { unstars: { day: 2, week: 2, month: 2 } }),
			],
		});
		expect(html).toContain("core-split");
		expect(html).toContain("core-rdetail");
	});

	it("shows a dash for a growth that is not shown", () => {
		const html = render({
			...view,
			repos: [repo("a/first", 1, 5, { growthPercent: null })],
		});
		expect(html).toMatch(/<span class="">—<\/span>/);
	});
});

describe("a period that is still collecting history", () => {
	const phrases: Record<Locale, [dated: string, undated: string]> = {
		vi: [
			"Chưa đủ dữ liệu lịch sử cho kỳ này; bảng xếp hạng bắt đầu từ",
			"Chưa đủ dữ liệu lịch sử cho kỳ này",
		],
		en: [
			"Not enough history for this period yet; rankings start on",
			"Not enough history for this period yet",
		],
	};

	for (const [locale, [dated, undated]] of Object.entries(phrases)) {
		it(`says so in ${locale}, with the start date when it is known`, () => {
			overwriteGetLocale(() => locale as Locale);
			const collecting = {
				kind: "rankings",
				state: "collecting",
				period: "month",
			} as const;
			const known = render({ ...collecting, startsOn: "2027-01-13" });
			expect(known).toContain(dated);
			expect(known).toContain("13");
			expect(known).not.toContain("core-rank-table");
			const unknown = render({ ...collecting, startsOn: null });
			expect(unknown).toContain(undated);
			expect(unknown).not.toContain(dated);
		});
	}
});
