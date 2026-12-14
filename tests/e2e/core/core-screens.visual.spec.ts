import { expect, type Page, test } from "@playwright/test";
import {
	compareWithPrototype,
	type Mask,
	prepareProduct,
	type ViewportName,
	viewports as viewportSizes,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import { compareKitScreen, readyKitScreen } from "../support/kit-screen";
import type { ToleranceTarget } from "../visual/tolerances";
import { waitForScreenSettled } from "./screen-settled";

// The populated design of each core screen, shown from sample content in the kit's screens area,
// against the same prototype screen: the whole screen region, in both themes, on a desktop and a
// phone. Pairs name each distinct header, control, row, card and chart frame.

type Pair = [name: string, prototype: string, product: string];
const asPairs = (pairs: Pair[]): GeometryPair[] =>
	pairs.map(([name, prototype, product]) => ({ name, prototype, product }));

// A chart below the fold waits for its entrance until it is seen: the page is scrolled through
// so each has played, then the entrances are finished.
async function settleScreen(page: Page) {
	await waitForScreenSettled(page);
	const charts = page.locator("[data-screen-region] .chart");
	for (let index = 0; index < (await charts.count()); index++) {
		await charts.nth(index).scrollIntoViewIfNeeded();
	}
	await page
		.locator('[data-screen-region] .chart[data-entrance="pending"]')
		.waitFor({ state: "detached" });
	await page.evaluate(() => {
		const region = document.querySelector("[data-screen-region]");
		for (const animation of region?.getAnimations({ subtree: true }) ?? [])
			animation.finish();
	});
}

const themes = ["dark", "light"] as const;
const viewports: ViewportName[] = ["desktop", "phone"];

type Screen = {
	id: string;
	target: ToleranceTarget;
	prototypeHash: string;
	/** What the prototype draws once its short first-visit skeleton is gone. */
	loaded: string;
	pairs: (viewport: ViewportName) => Pair[];
	masks?: Mask[];
	/** Elements the prototype draws for something the product does not have, removed before comparing. */
	onlyInPrototype?: string[];
};

const headerPairs: Pair[] = [
	["page header", ".page-header", ".page-header"],
	["title", ".page-header h1", ".page-header h1"],
	["lead", ".page-header .t-lead", ".page-header .t-lead"],
];

// The indicator beside the feed's title draws only for a stream the screen is really
// subscribed to, and the key hints name the keys the product binds.
const feedMasks: Mask[] = [
	{
		reason:
			"the live indicator renders only for a real stream, and the kit has none",
		hide: true,
		product: [],
		prototype: [".page-header__actions"],
	},
	{
		reason:
			"the key hints name the keys the product binds: it has no save key, and binds O for the original",
		hide: true,
		product: [".core-keys"],
		prototype: [".core-keys"],
	},
];

const digestPairs = (viewport: ViewportName): Pair[] => [
	["digest page", ".core-digest", ".core-digest"],
	["digest layout", ".core-digest__layout", ".core-digest__layout"],
	["quick links", ".core-ednav--top", ".core-ednav--top"],
	["edition", ".core-edition", ".core-edition"],
	["edition head", ".core-edition__head", ".core-edition__head"],
	["edition title", ".core-edition__title", ".core-edition__title"],
	["edition headline", ".core-edition__headline", ".core-edition__headline"],
	["edition meta", ".core-edition__meta", ".core-edition__meta"],
	["edition section", ".core-edition__section", ".core-edition__section"],
	["section heading", ".core-edition__h2", ".core-edition__h2"],
	["lead story", ".core-story.is-lead", ".core-story.is-lead"],
	["story title", ".core-story__title", ".core-story__title"],
	["story excerpt", ".core-story__excerpt", ".core-story__excerpt"],
	["read button", ".core-story__read", ".core-story__read"],
	["repository list", ".core-edrepos", ".core-edrepos"],
	["repository row", ".core-edrepos li", ".core-edrepos li"],
	["repository description", ".core-edrepos__desc", ".core-edrepos__desc"],
	["release list", ".core-edrel", ".core-edrel"],
	[
		"edition links",
		".core-edition__foot .core-ednav",
		".core-edition__foot .core-ednav",
	],
	["edition link", ".core-ednav__link", ".core-ednav__link"],
	["archive", ".core-digest__archive", ".core-digest__archive"],
	["archive item", ".core-arch__item", ".core-arch__item"],
	...(viewport === "phone" ? [] : []),
];

// The note under the edition says the sample digests come from sample data: only the prototype
// has it.
const digestMasks: Mask[] = [
	{
		reason:
			"the prototype's own note that its editions are built from sample data",
		hide: true,
		product: [],
		prototype: [".core-edition__foot > p"],
	},
];

const comparePairs = (viewport: ViewportName): Pair[] => [
	["compare page", ".core-compare", ".core-compare"],
	["compare body", ".core-compare__body", ".core-compare__body"],
	["picks row", ".core-cmp-picks", ".core-cmp-picks"],
	["chip list", ".core-cmp-chips", ".core-cmp-chips"],
	["add control", ".core-cmp-add", ".core-cmp-add"],
	["chart card", ".core-section", ".core-section"],
	["chart note", ".core-cmp-note", ".core-cmp-note"],
	["chart frame", ".core-chart", ".core-chart"],
	["side-by-side section", ".core-section-plain", ".core-section-plain"],
	...(viewport === "phone"
		? ([
				["metric blocks", ".core-cmp-blocks", ".core-cmp-blocks"],
				["metric block", ".core-cmp-metric", ".core-cmp-metric"],
				["metric row", ".core-cmp-metric__row", ".core-cmp-metric__row"],
			] as Pair[])
		: ([
				["table", ".core-cmp-table", ".core-cmp-table"],
				["table header", ".core-cmp-table thead", ".core-cmp-table thead"],
				["table row", ".core-cmp-table tbody tr", ".core-cmp-table tbody tr"],
			] as Pair[])),
];

// The prototype draws a live indicator beside the freshness line and a key hint for saving; the
// product has no live stream and no saved repositories. Both are taken off the prototype page
// (hiding them would keep their space and move what follows).
const rankingsOnlyInPrototype = [
	".core-fresh .live",
	".core-keys__item:last-child",
];

// The prototype draws the intro inside the page header, which then takes the intro's width; the
// product's header holds the title alone, so only the intro is compared.
const rankingsPairs = (viewport: ViewportName): Pair[] => [
	["intro", ".core-rank__intro", ".core-rank__intro"],
	["toolbar", ".core-rank__toolbar", ".core-rank__toolbar"],
	[
		"period switch",
		".core-rank__toolbar .segmented",
		".core-rank__toolbar .av-segmented",
	],
	["legend", ".core-rank-legend", ".core-rank-legend"],
	...(viewport === "phone"
		? ([
				["filter button", ".core-rank__filterbtn", ".core-rank__filterbtn"],
				["row list", ".core-rank-list", ".core-rank-list"],
				["row", ".core-rrow", ".core-rrow"],
				["row gain", ".core-rrow__nums", ".core-rrow__nums"],
			] as Pair[])
		: ([
				["table", ".core-rank-table", ".core-rank-table"],
				["table header", ".core-rank-table thead", ".core-rank-table thead"],
				[
					"table row",
					".core-rank-table tbody tr:first-child",
					".core-rank-table tbody tr:first-child",
				],
				["rank cell", ".core-rankcell", ".core-rankcell"],
				["gain stack", ".core-gainstack", ".core-gainstack"],
				["trend", ".core-col-trend .sparkline", ".core-col-trend .sparkline"],
			] as Pair[])),
];

// The prototype draws a live indicator beside the freshness line and a "sample data" badge in the
// legend of the daily chart; the product has no live stream and its figures are not samples. Both
// are taken off the prototype page.
const repoOnlyInPrototype = [".core-fresh .live", ".core-micro__legend .badge"];

const repoPairs = (viewport: ViewportName): Pair[] => [
	["breadcrumbs", ".core-repo .breadcrumbs", ".core-repo .breadcrumbs"],
	["head", ".core-repo__head", ".core-repo__head"],
	["title", ".core-repo__title", ".core-repo__title"],
	["description", ".core-repo__desc", ".core-repo__desc"],
	["meta row", ".core-repo__meta", ".core-repo__meta"],
	["rank", ".core-repo__rank", ".core-repo__rank"],
	["topic chip", ".core-repo__meta .chip", ".core-repo__meta .av-chip"],
	["freshness", ".core-fresh", ".core-fresh"],
	["actions", ".core-repo__actions", ".core-repo__actions"],
	[
		"compare button",
		".core-repo__actions > :nth-child(2)",
		".core-repo__actions > :nth-child(2)",
	],
	["stats", ".core-repo__stats", ".core-repo__stats"],
	["stat", ".core-repo__stats .stat", ".core-repo__stats .stat"],
	["stat figure", ".stat__value", ".stat__value"],
	["sections", ".core-repo__grid", ".core-repo__grid"],
	["history card", ".core-repo__wide", ".core-repo__wide"],
	[
		"history header",
		".core-repo__wide .card__header",
		".core-repo__wide .card__header",
	],
	[
		"history controls",
		".core-repo__wide .segmented",
		".core-repo__wide .av-segmented",
	],
	[
		"history chart",
		".core-repo__wide .core-chart",
		".core-repo__wide .core-chart",
	],
	[
		"daily card",
		".core-section:nth-of-type(2)",
		".core-section:nth-of-type(2)",
	],
	["rank card", ".core-section:nth-of-type(3)", ".core-section:nth-of-type(3)"],
	["news card", ".core-section:nth-of-type(4)", ".core-section:nth-of-type(4)"],
	[
		"related card",
		".core-section:nth-of-type(5)",
		".core-section:nth-of-type(5)",
	],
	[
		"daily header",
		".core-section:nth-of-type(2) .card__header",
		".core-section:nth-of-type(2) .card__header",
	],
	[
		"daily note",
		".core-section:nth-of-type(2) .card__header > span.t-sm",
		".core-section:nth-of-type(2) .card__header > span.t-sm",
	],
	["micro chart", ".core-micro", ".core-micro"],
	["micro legend", ".core-micro__legend", ".core-micro__legend"],
	["micro plot", ".core-micro__plot", ".core-micro__plot"],
	["micro axis", ".core-micro__x", ".core-micro__x"],
	["micro readout", ".core-micro__readout", ".core-micro__readout"],
	["news list", ".core-newslist", ".core-newslist"],
	["news row", ".core-newslist__row", ".core-newslist__row"],
	["news title", ".core-newslist__title", ".core-newslist__title"],
	["related list", ".core-related", ".core-related"],
	["related row", ".core-related__row", ".core-related__row"],
	["related gain", ".core-related__gain", ".core-related__gain"],
	// Narrow screens drop the trend lines from the related rows.
	...(viewport === "phone"
		? []
		: ([
				[
					"related trend",
					".core-related .sparkline",
					".core-related .sparkline",
				],
			] as Pair[])),
];

const screens: Screen[] = [
	{
		id: "rankings",
		target: "core-rankings",
		prototypeHash: "rankings",
		loaded: ".core-rank-host .core-rank-rows",
		pairs: rankingsPairs,
		onlyInPrototype: rankingsOnlyInPrototype,
	},
	{
		id: "repo",
		target: "core-repo",
		prototypeHash: "repo-astral-sh--uv",
		loaded: ".core-repo__grid .core-related",
		pairs: repoPairs,
		onlyInPrototype: repoOnlyInPrototype,
	},
	{
		id: "compare",
		target: "core-compare",
		prototypeHash: "compare?ids=astral-sh--uv,ollama--ollama,oven-sh--bun",
		loaded: ".core-cmp-picks .chip",
		pairs: comparePairs,
	},
	{
		id: "digest",
		target: "core-digest",
		prototypeHash: "digest",
		loaded: ".core-edition",
		pairs: digestPairs,
		masks: digestMasks,
	},
	{
		id: "digest-day",
		target: "core-digest-day",
		prototypeHash: "digest-20261122",
		loaded: ".core-edition",
		pairs: digestPairs,
		masks: digestMasks,
	},
	{
		id: "search",
		target: "core-search",
		prototypeHash: "search?q=uv",
		loaded: ".core-sr__item",
		pairs: () => [
			...headerPairs,
			["search box", ".core-search__box", ".core-search__box"],
			["search field", ".core-search__input", ".core-search__input"],
			["key hint", ".core-search__keys", ".core-search__keys"],
			["result types", ".core-search__types", ".core-search__types"],
			["result list", ".core-search__results", ".core-search__results"],
			["result group", ".core-sr__group", ".core-sr__group"],
			["group label", ".core-sr__glabel", ".core-sr__glabel"],
			["result row", ".core-sr__item", ".core-sr__item"],
			["row label", ".core-sr__label", ".core-sr__label"],
			["row sub line", ".core-sr__sub", ".core-sr__sub"],
		],
	},
	{
		id: "feed",
		target: "core-feed",
		prototypeHash: "feed",
		loaded: ".core-news",
		pairs: (viewport) => [
			...headerPairs,
			// Wide screens show the scope and the filter groups; phones show one summary row.
			...(viewport === "phone"
				? ([
						["summary row", ".core-feed-compact", ".core-feed-compact"],
						[
							"filters button",
							".core-feed-compact__btn",
							".core-feed-compact__btn",
						],
					] as Pair[])
				: ([
						["scope", ".core-feed-scope", ".core-feed-scope"],
						["filters", ".core-filters", ".core-filters"],
						["filter group", ".core-filter", ".core-filter"],
					] as Pair[])),
			["feed list", ".core-feed-list", ".core-feed-list"],
			["story", ".core-news", ".core-news"],
			["story meta", ".core-news__meta", ".core-news__meta"],
			["story title", ".core-news__title", ".core-news__title"],
			["story excerpt", ".core-news__excerpt", ".core-news__excerpt"],
			["story foot", ".core-news__foot", ".core-news__foot"],
			["end note", ".core-feed-end", ".core-feed-end"],
		],
		masks: feedMasks,
	},
];

for (const screen of screens) {
	for (const viewport of viewports) {
		for (const theme of themes) {
			test(`the ${screen.id} screen matches the prototype in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				await compareKitScreen({
					page,
					screenId: screen.id,
					prototypeHash: screen.prototypeHash,
					role: "guest",
					viewport,
					theme,
					locale: "vi",
					target: screen.target,
					pairs: asPairs(screen.pairs(viewport)),
					mask: screen.masks,
					prepare: {
						product: settleScreen,
						prototype: async (prototype) => {
							await prototype
								.locator(`#av-main .screen-host ${screen.loaded}`)
								.first()
								.waitFor();
							// The prototype draws a chart at a fallback width first and redraws at the
							// measured width a frame later; the screenshot waits for the second drawing.
							await prototype.waitForFunction(() =>
								Array.from(
									document.querySelectorAll(
										"#av-main .screen-host .chart__plot",
									),
								).every((plot) => {
									const svg = plot.querySelector("svg");
									return (
										svg !== null &&
										Math.abs(svg.viewBox.baseVal.width - plot.clientWidth) <= 1
									);
								}),
							);
							for (const selector of screen.onlyInPrototype ?? []) {
								await prototype
									.locator(`#av-main .screen-host ${selector}`)
									.evaluateAll((nodes) => {
										for (const node of nodes) node.remove();
									});
							}
							// A full-page capture resizes the viewport to the page's height. The prototype
							// redraws its charts on every size change, so the page is brought to that
							// size first and the capture then changes nothing.
							const size = prototype.viewportSize();
							const height = await prototype.evaluate(
								() => document.documentElement.scrollHeight,
							);
							if (size) await prototype.setViewportSize({ ...size, height });
						},
					},
				});
			});
		}
	}
}

// The prototype opens a story in a dialog and the product gives it a page, so the frames around
// the story differ by design; the story's own body is what the two draw alike.
// Only text carries a colour here: the dialog's own frame sets the colour the story's boxes inherit.
const itemPairs: GeometryPair[] = asPairs([
	["excerpt", ".core-item__excerpt", ".core-item__excerpt"],
	["fact name", ".core-item__facts dt", ".core-item__facts dt"],
	["fact value", ".core-item__facts dd", ".core-item__facts dd"],
]);

for (const viewport of viewports) {
	for (const theme of themes) {
		test(`the feed item matches the prototype in ${theme} at ${viewport}`, async ({
			page,
		}) => {
			// The dialog is narrower than the page, so the product's story takes the dialog's width.
			let dialogWidth: (width: number) => void = () => undefined;
			const width = new Promise<number>((resolve) => {
				dialogWidth = resolve;
			});
			await compareWithPrototype({
				page,
				productPath: "/kit/screens/feed-item",
				prototypeHash: "feed?item=n1",
				region: {
					product: "[data-screen-region] .core-item",
					prototype: ".core-item",
				},
				viewport,
				theme,
				locale: "vi",
				target: "core-feed-item",
				pairs: itemPairs,
				freeze: true,
				ready: ".core-item",
				prepare: {
					prototype: async (prototype) => {
						// The dialog slides and scales in; its box is the capture rectangle, so it is
						// measured only once that entrance has finished.
						await prototype.evaluate(() =>
							Promise.all(
								Array.from(
									document.querySelectorAll("dialog.dialog"),
									(dialog) =>
										Promise.all(
											dialog
												.getAnimations({ subtree: true })
												.map((animation) => animation.finished),
										),
								),
							),
						);
						// The dialog sets a roomier line height than the page body the product uses.
						await prototype.addStyleTag({
							content: ".core-item { line-height: var(--lh-ui); }",
						});
						const box = await prototype.locator(".core-item").boundingBox();
						dialogWidth(box?.width ?? 0);
					},
					product: async (product) => {
						await waitForScreenSettled(product);
						const fixed = await width;
						await product.addStyleTag({
							content: `[data-screen-region] .core-item { box-sizing: border-box; width: ${fixed}px; }`,
						});
					},
				},
			});
		});
	}
}

// States the design has no screen for, so each is held to the product's own picture of it.
const productStates = [
	{ id: "rankings-collecting", loaded: ".core-rank .empty" },
	{ id: "repo-net-flow", loaded: ".core-repo__grid .core-related" },
	{ id: "repo-short-history", loaded: ".core-repo__grid .core-related" },
];

for (const { id, loaded } of productStates) {
	for (const viewport of viewports) {
		for (const theme of themes) {
			test(`the ${id} state looks as recorded in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				await prepareProduct(
					page,
					{
						productPath: `/kit/screens/${id}`,
						viewport,
						theme,
						locale: "vi",
					},
					readyKitScreen,
				);
				await page.locator(loaded).first().waitFor();
				await settleScreen(page);
				// The page is made as tall as its content so the capture changes no size.
				const height = await page.evaluate(
					() => document.documentElement.scrollHeight,
				);
				await page.setViewportSize({ ...viewportSizes[viewport], height });
				await settleScreen(page);
				await expect(page.locator(readyKitScreen)).toHaveScreenshot(
					`${id}-${theme}-${viewport}.png`,
				);
			});
		}
	}
}

test("the collecting state is said in English too", async ({
	page,
	context,
	baseURL,
}) => {
	await context.addCookies([
		{ name: "PARAGLIDE_LOCALE", value: "en", url: baseURL as string },
	]);
	await page.goto("/kit/screens/rankings-collecting");
	await expect(
		page.getByRole("heading", {
			name: /Not enough history for this period yet; rankings start on/,
		}),
	).toBeVisible();
});

test("a short history keeps its drawing inside the plot", async ({ page }) => {
	await page.goto("/kit/screens/repo-short-history");
	await waitForScreenSettled(page);
	const plot = page.locator(".core-flow .core-micro__plot");
	const drawing = await plot.locator(".core-micro__svg").boundingBox();
	const frame = await plot.boundingBox();
	expect(drawing?.height).toBeLessThanOrEqual(frame?.height ?? 0);
});

test("a repository without unstars draws the net change alone", async ({
	page,
}) => {
	await page.goto("/kit/screens/repo-net-flow");
	const flow = page.locator(".core-flow");
	await expect(flow.locator(".core-flow__up").first()).toBeAttached();
	await expect(flow.locator(".core-flow__down").first()).toBeAttached();
	await expect(flow.locator(".core-flow__net")).toHaveCount(0);
});
