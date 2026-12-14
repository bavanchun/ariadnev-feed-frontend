import { expect, test } from "@playwright/test";
import {
	compareWithPrototype,
	type Mask,
	type ViewportName,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import type { Locale, Theme } from "../support/prototype";
import type { ToleranceTarget } from "../visual/tolerances";

// The prototype keeps every component in one kit section, so each part is compared by the
// sub-section that holds it. Selectors are written so that they match the same part on both
// sides and nothing else.
type Part = {
	target: ToleranceTarget;
	region: string;
	locales: Locale[];
	pairs: GeometryPair[];
	masks?: Mask[];
};

const same = (
	name: string,
	region: string,
	selector: string,
): GeometryPair => ({
	name,
	prototype: `${region} ${selector}`,
	product: `${region} ${selector}`,
});

// The prototype names a list row `list-item`; the product names it `list-row`, because Tailwind
// already has a `list-item` utility that sets the display.
const rowPair = (name: string, part: string): GeometryPair => ({
	name,
	prototype: `.kit-sub:has(.list--divided a) .list-item${part}`,
	product: `.kit-sub:has(.list--divided a) .list-row${part}`,
});

const badgesRegion = ".kit-sub:has(.avatar-stack)";
const cardsRegion = ".kit-sub:has(.card--tint)";
const tableRegion = ".kit-sub:has(.th-sort)";
const listRegion = ".kit-sub:has(.list--divided a)";
const dataRegion = ".kit-sub:has(.kit-stats)";
const navRegion = ".kit-sub:has(.breadcrumbs)";
const statesRegion = ".kit-demo:has(.sk-title):has(.empty__icon)";
const progressRegion = ".kit-demo:has(.progress)";

const parts: Part[] = [
	{
		target: "kit-display-badges",
		region: badgesRegion,
		locales: ["vi", "en"],
		pairs: [
			same("badge", badgesRegion, ".badge"),
			same("count", badgesRegion, ".count"),
			same("avatar", badgesRegion, ".avatar"),
			same("avatar stack", badgesRegion, ".avatar-stack"),
		],
	},
	{
		target: "kit-display-cards",
		region: cardsRegion,
		locales: ["vi", "en"],
		pairs: [
			same("card", cardsRegion, ".card"),
			same("tile title", cardsRegion, ".card__title"),
			same("tile figure", cardsRegion, ".stat__value"),
			same("tile caption", cardsRegion, ".t-sm"),
		],
	},
	{
		target: "kit-display-table",
		region: tableRegion,
		locales: ["vi", "en"],
		pairs: [
			same("table frame", tableRegion, ".table-wrap"),
			same("table header cell", tableRegion, ".table th"),
			same("table cell", tableRegion, ".table td"),
			same("sort button", tableRegion, ".th-sort"),
			same("row", tableRegion, ".table tbody tr"),
		],
	},
	{
		target: "kit-display-list",
		region: listRegion,
		locales: ["vi"],
		pairs: [
			same("list", listRegion, ".list"),
			rowPair("list row", ""),
			rowPair("row title", "__title"),
			rowPair("row meta", "__meta"),
			rowPair("row end", "__end"),
		],
	},
	{
		target: "kit-display-data",
		region: dataRegion,
		locales: ["vi", "en"],
		masks: [
			{
				reason:
					"the prototype counts the first figure up from zero when the page opens, so it is mid-count in its screenshot",
				product: [`${dataRegion} .kit-stats .stat:first-child .stat__value`],
				prototype: [`${dataRegion} .kit-stats .stat:first-child .stat__value`],
			},
		],
		pairs: [
			same("stat", dataRegion, ".stat"),
			same("stat label", dataRegion, ".stat__label"),
			same("stat row", dataRegion, ".stat__row"),
			same("stat meta", dataRegion, ".stat__meta"),
			same("delta", dataRegion, ".delta"),
			same("key cap", dataRegion, ".kbd"),
			same("key combo", dataRegion, ".kbd-combo"),
			same("live indicator", dataRegion, ".live"),
			same("live dot", dataRegion, ".live__dot"),
			{
				name: "inline code",
				prototype: `${dataRegion} .t-sm code`,
				product: `${dataRegion} .t-sm code`,
			},
			same("code block", dataRegion, ".code-block"),
			{
				name: "code block copy button",
				prototype: `${dataRegion} .code-block__copy`,
				product: `${dataRegion} .code-block__actions button`,
			},
		],
	},
	{
		target: "kit-display-nav",
		region: navRegion,
		locales: ["vi"],
		masks: [
			{
				reason:
					"the prototype shows numbered pages here; the product replaces them with cursor pagination, shown in its own section",
				hide: true,
				product: [],
				prototype: [`${navRegion} .stack > div:has(> .pagination)`],
			},
		],
		pairs: [
			same("breadcrumbs", navRegion, ".breadcrumbs"),
			same("crumb", navRegion, ".breadcrumbs li"),
			same("current crumb", navRegion, '.breadcrumbs [aria-current="page"]'),
		],
	},
	{
		target: "kit-display-states",
		region: statesRegion,
		locales: ["vi", "en"],
		pairs: [
			same("empty state", statesRegion, ".empty"),
			same("empty icon", statesRegion, ".empty__icon"),
			same("empty title", statesRegion, ".empty__title"),
			same("empty text", statesRegion, ".empty__text"),
			same("empty actions", statesRegion, ".empty__actions"),
			same("skeleton line", statesRegion, ".sk-line"),
			same("skeleton card", statesRegion, ".card"),
		],
	},
	{
		target: "kit-display-progress",
		region: progressRegion,
		locales: ["vi"],
		masks: [
			{
				reason:
					"the spinner and the meters belong to the button and chart sections, which draw them",
				hide: true,
				product: [],
				prototype: [
					`${progressRegion} .kit-grid-2 > :nth-child(2)`,
					`${progressRegion} .cluster:has(.spinner)`,
				],
			},
		],
		pairs: [
			{
				name: "progress bar",
				prototype: `${progressRegion} .kit-grid-2 > :first-child .progress`,
				product: `${progressRegion} .progress`,
			},
			{
				name: "progress fill",
				prototype: `${progressRegion} .kit-grid-2 > :first-child .progress:not(.progress--indeterminate) .progress__bar`,
				product: `${progressRegion} .progress:not(.progress--indeterminate) .progress__bar`,
			},
			same("state label", progressRegion, ".kit-state__label"),
		],
	},
];

const themes: Theme[] = ["dark", "light"];
const viewportNames: ViewportName[] = ["desktop", "phone"];

for (const part of parts) {
	for (const locale of part.locales) {
		for (const theme of themes) {
			for (const viewport of viewportNames) {
				test(`${part.target} matches the prototype in ${theme}, ${viewport}, ${locale}`, async ({
					page,
				}) => {
					await compareWithPrototype({
						page,
						productPath: "/kit",
						prototypeHash: "kit",
						region: part.region,
						target: part.target,
						viewport,
						theme,
						locale,
						masks: part.masks,
						pairs: part.pairs,
					});
				});
			}
		}
	}
}

// The unavailable state has no counterpart in the prototype. It reuses the empty state's
// layout, so each of its parts must sit in its card exactly where the empty state's parts sit
// in theirs, and the empty state itself is compared with the prototype above.
for (const theme of themes) {
	test(`the unavailable state keeps the empty layout in ${theme}`, async ({
		page,
		context,
		baseURL,
	}) => {
		await context.addCookies([
			{ name: "av-theme", value: theme, url: baseURL as string },
		]);
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto("/kit");
		const offsets = (selector: string) =>
			page.evaluate((card) => {
				const root = document.querySelector(card);
				if (!root) return null;
				const box = root.getBoundingClientRect();
				return ["empty__icon", "empty__title", "empty__text"].map((name) => {
					const part = root.querySelector(`.${name}`)?.getBoundingClientRect();
					const style = getComputedStyle(
						root.querySelector(`.${name}`) as Element,
					);
					return {
						name,
						top: part ? Math.round(part.top - box.top) : null,
						fontSize: style.fontSize,
						fontWeight: style.fontWeight,
						color: style.color,
					};
				});
			}, selector);
		const empty = await offsets(".kit-demo:has(.sk-title) .card:has(.empty)");
		const unavailable = await offsets(".kit-display-unavailable-page");
		// Top offsets depend on the copy's line count above them; type and colour must match.
		expect(
			unavailable?.map(({ name, fontSize, fontWeight, color }) => ({
				name,
				fontSize,
				fontWeight,
				color,
			})),
			"unavailable reuses the empty layout",
		).toEqual(
			empty?.map(({ name, fontSize, fontWeight, color }) => ({
				name,
				fontSize,
				fontWeight,
				color,
			})),
		);
		expect(unavailable?.[0]?.top, "icon sits at the same top").toBe(
			empty?.[0]?.top,
		);
	});
}
