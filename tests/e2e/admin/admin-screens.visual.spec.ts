import { test } from "@playwright/test";
import { waitForScreenSettled } from "../core/screen-settled";
import type { ViewportName } from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import { compareKitScreen } from "../support/kit-screen";
import type { Locale } from "../support/prototype";
import type { ToleranceTarget } from "../visual/tolerances";

// The populated design of each admin screen, shown by its kit entry, against the same prototype
// route with the admin role: the whole screen region, nothing clipped for data.

const themes = ["dark", "light"] as const;
const viewports: ViewportName[] = ["desktop", "phone"];

type Pair = [name: string, prototype: string, product?: string];
// The product holds a table and a list of cards and shows one of them by width, so a pair of one
// variant is looked for inside that variant, and every pair inside the screen region (the page
// around it holds frame elements of its own).
type Scope = "wide" | "narrow" | "both";
const scopeOf = (scope: Scope) =>
	scope === "wide"
		? "[data-screen-region] .adm-wide-only "
		: scope === "narrow"
			? "[data-screen-region] .adm-narrow-only "
			: "[data-screen-region] ";
const asPairs = (pairs: Pair[], scope: Scope): GeometryPair[] =>
	pairs.map(([name, prototype, product]) => ({
		name,
		prototype,
		product: `${scopeOf(scope)}${product ?? prototype}`,
	}));

// The header's frame is the same on every screen.
const header: Pair[] = [
	["page header", ".page-header"],
	["page title", ".page-header h1"],
];

type Screen = {
	id: string;
	hash: string;
	target: ToleranceTarget;
	locales: Locale[];
	/** The product holds both a table and cards and shows one by width. */
	tabular?: boolean;
	/** Pairs on both sizes. */
	pairs: Pair[];
	/** Pairs of a table, which a phone shows as cards. */
	desktop?: Pair[];
	/** Pairs of the cards a phone shows instead of a table. */
	phone?: Pair[];
};

const screens: Screen[] = [
	{
		id: "admin",
		hash: "admin",
		target: "admin-screen",
		locales: ["vi", "en"],
		pairs: [
			...header,
			["attention item", ".adm-attn__item"],
			["attention glyph", ".adm-attn__glyph"],
			["panel", ".adm-panel"],
			["panel header", ".adm-panel .card__header"],
			["health verdict", ".adm-health__verdict"],
			["health check", ".adm-health__row"],
			["shortcut", ".adm-shortcuts li"],
			["recent row", ".adm-recent li"],
		],
		desktop: [
			["reading row", ".adm-readouts tbody tr", ".adm-readouts-wrap tbody tr"],
		],
	},
	{
		id: "admin-sources",
		tabular: true,
		hash: "admin-sources",
		target: "admin-sources-screen",
		locales: ["vi"],
		pairs: [
			...header,
			["toolbar", ".adm-toolbar"],
			["search", ".adm-search", ".av-input-wrap:has(> .adm-search)"],
			["restricted banner", ".banner"],
		],
		desktop: [
			[
				"source row",
				".adm-src-table tbody tr[data-id]",
				".adm-src-wrap tbody tr[data-id]",
			],
			["source name", ".adm-src-name"],
			["feed url", ".adm-url__box"],
			["failure block", ".adm-fail"],
		],
		phone: [["source card", ".adm-card"]],
	},
	{
		id: "admin-moderation",
		hash: "admin-moderation",
		target: "admin-moderation-screen",
		locales: ["vi"],
		pairs: [
			...header,
			["toolbar", ".adm-toolbar"],
			["queue item", ".adm-q__item"],
			["queue title", ".adm-q__title"],
		],
		desktop: [
			["key legend", ".adm-keys__line"],
			["preview pane", ".adm-preview-pane"],
			["preview actions", ".adm-preview__actions"],
			["preview link", ".adm-preview .btn--link", ".adm-preview > a"],
		],
	},
	{
		id: "admin-users",
		tabular: true,
		hash: "admin-users",
		target: "admin-users-screen",
		locales: ["vi"],
		pairs: [
			...header,
			["toolbar", ".adm-toolbar"],
			["search", ".adm-search", ".av-input-wrap:has(> .adm-search)"],
			["pager", ".pagination"],
		],
		desktop: [
			["user row", ".adm-users-table tbody tr", ".adm-users-wrap tbody tr"],
			["user cell", ".adm-usercell"],
		],
		phone: [["user card", ".adm-card"]],
	},
	{
		id: "admin-digests",
		tabular: true,
		hash: "admin-digests",
		target: "admin-digests-screen",
		locales: ["vi"],
		pairs: [
			...header,
			["panel", ".adm-panel"],
			["story", ".adm-story"],
			["check", ".adm-checks li"],
			["preview", ".adm-pv"],
		],
		desktop: [
			["past row", ".adm-section .table tbody tr", ".adm-past-wrap tbody tr"],
		],
		phone: [["past card", ".adm-card"]],
	},
	{
		id: "admin-ingestion",
		tabular: true,
		hash: "admin-ingestion",
		target: "admin-ingestion-screen",
		locales: ["vi"],
		pairs: [
			...header,
			["stage", ".adm-stage"],
			["chart panel", ".adm-charts .adm-panel"],
			["section head", ".adm-section__head"],
		],
		desktop: [
			[
				"dead letter row",
				".adm-dead-table tbody tr",
				".adm-dead-wrap tbody tr",
			],
		],
		phone: [["card", ".adm-card"]],
	},
	{
		id: "admin-api",
		tabular: true,
		hash: "admin-api",
		target: "admin-api-screen",
		locales: ["vi"],
		pairs: [...header, ["chart panel", ".adm-api-charts .adm-panel"]],
		desktop: [
			["key row", ".adm-keys-table tbody tr", ".adm-keys-wrap tbody tr"],
			["usage", ".adm-usage"],
		],
		phone: [["key card", ".adm-card"]],
	},
	{
		id: "admin-audit",
		tabular: true,
		hash: "admin-audit",
		target: "admin-audit-screen",
		locales: ["vi"],
		pairs: [
			...header,
			["filters", ".adm-audit-filters"],
			["pager", ".pagination"],
		],
		desktop: [["event row", ".adm-audit-table tbody tr"]],
		phone: [["event card", ".adm-card"]],
	},
];

for (const screen of screens) {
	for (const viewport of viewports) {
		const variant =
			(viewport === "desktop" ? screen.desktop : screen.phone) ?? [];
		const variantScope: Scope = !screen.tabular
			? "both"
			: viewport === "desktop"
				? "wide"
				: "narrow";
		const pairs = [
			...asPairs(screen.pairs, "both"),
			...asPairs(variant, variantScope),
		];
		for (const theme of themes) {
			for (const locale of screen.locales) {
				test(`the ${screen.id} kit screen matches the prototype in ${theme} at ${viewport} in ${locale}`, async ({
					page,
				}) => {
					await compareKitScreen({
						page,
						screenId: screen.id,
						prototypeHash: screen.hash,
						role: "admin",
						viewport,
						theme,
						locale,
						target: screen.target,
						pairs,
						prepare: {
							// A chart below the fold waits for its entrance until it is seen: each is
							// scrolled to, then the entrances are finished.
							product: async (product) => {
								await waitForScreenSettled(product);
								const charts = product.locator("[data-screen-region] .chart");
								for (let index = 0; index < (await charts.count()); index++) {
									await charts.nth(index).scrollIntoViewIfNeeded();
								}
								await product
									.locator(
										'[data-screen-region] .chart[data-entrance="pending"]',
									)
									.waitFor({ state: "detached" });
								await product.evaluate(() => {
									const region = document.querySelector("[data-screen-region]");
									for (const animation of region?.getAnimations({
										subtree: true,
									}) ?? [])
										animation.finish();
								});
							},
							// The prototype draws a chart at a fallback width first and redraws at the
							// measured width a frame later.
							prototype: async (prototype) => {
								await prototype.waitForFunction(() =>
									Array.from(
										document.querySelectorAll(
											"#av-main .screen-host .chart__plot",
										),
									).every((plot) => {
										const svg = plot.querySelector("svg");
										return (
											svg !== null &&
											Math.abs(svg.viewBox.baseVal.width - plot.clientWidth) <=
												1
										);
									}),
								);
								// A full-page capture resizes the viewport to the page's height, and the
								// prototype redraws its charts on every size change: bring it to that size
								// first so the capture changes nothing.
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
}
