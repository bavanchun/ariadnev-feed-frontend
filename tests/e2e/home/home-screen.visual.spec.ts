import { test } from "@playwright/test";
import type { ViewportName } from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import { compareKitScreen } from "../support/kit-screen";
import type { Theme } from "../support/prototype";
import type { ToleranceTarget } from "../visual/tolerances";
import {
	applyPreset,
	editProduct,
	editPrototype,
	settleAfterPresetProduct,
	settleAfterPresetPrototype,
	settleProduct,
	settlePrototype,
} from "./support";

// The home sample screen is the populated home design, drawn from the prototype's own sample
// data, against the prototype's `#home` with a member signed in. Nothing is masked: tile bodies
// are compared along with the frames.

const same = (name: string, selector: string): GeometryPair => ({
	name,
	prototype: `#av-main .screen-host ${selector}`,
	product: `[data-screen-region] ${selector}`,
});

type LayoutId =
	| "full"
	| "balanced"
	| "repos-first"
	| "news-first"
	| "minimal"
	| "vietnamese";

const everyLayout: LayoutId[] = [
	"full",
	"balanced",
	"repos-first",
	"news-first",
	"minimal",
	"vietnamese",
];

// The page header, then every part a tile body draws. A selector is compared across all its
// matches, so each variant a layout shows (hero or list, wide or narrow) is checked wherever it
// appears. A part that only some layouts draw is listed with the layouts that draw it.
const always: GeometryPair[] = [
	same("page header", ".page-header"),
	same("greeting", ".page-header h1"),
	same("date line", ".core-home__date"),
	same("freshness line", ".core-fresh"),
	same("tile", ".bento-tile"),
	same("tile heading", ".tile-title"),
	same("tile note", ".tile-content .tile-meta"),
	same("list row", ".tile-row"),
	same("list row name", ".tile-row__name"),
	same("list row figure", ".tile-row__num"),
];
// Edit mode hides each tile's definition and link, and a hidden element has no box to compare.
const viewOnly: { pair: GeometryPair; layouts: LayoutId[] }[] = [
	{ pair: same("view all link", ".tile-more"), layouts: everyLayout },
	{
		pair: same("tile definition", ".tile-def"),
		layouts: ["full", "balanced", "repos-first", "vietnamese"],
	},
];
const sometimes: { pair: GeometryPair; layouts: LayoutId[] }[] = [
	{
		pair: same("big figure", ".tile-big"),
		layouts: ["full", "balanced", "repos-first", "minimal", "vietnamese"],
	},
	{
		pair: same("figure label", ".tile-label"),
		layouts: ["full", "balanced", "minimal", "vietnamese"],
	},
	{ pair: same("mid figure", ".tile-mid"), layouts: ["repos-first"] },
	{
		pair: same("pulse figures", ".pulse-stats > div"),
		layouts: ["repos-first"],
	},
	{
		pair: same("news row", ".tile-news__row"),
		layouts: ["full", "balanced", "news-first", "minimal", "vietnamese"],
	},
	{
		pair: same("news title", ".tile-news__title"),
		layouts: ["full", "balanced", "news-first", "minimal", "vietnamese"],
	},
	{
		pair: same("news meta", ".tile-news__meta"),
		layouts: ["full", "balanced", "news-first", "minimal", "vietnamese"],
	},
	{
		pair: same("rising hero", ".rising-hero"),
		layouts: ["full", "balanced", "repos-first", "vietnamese"],
	},
	{
		pair: same("Vietnamese hero", ".vi-hero"),
		layouts: ["full", "news-first"],
	},
	{ pair: same("language bar", ".hbar"), layouts: ["full", "repos-first"] },
	{
		pair: same("digest headline", ".digest-tile__headline"),
		layouts: ["full", "balanced", "news-first", "vietnamese"],
	},
	{
		pair: same("digest button", ".digest-tile__cta"),
		layouts: ["full", "balanced", "news-first", "vietnamese"],
	},
	{ pair: same("saved card", ".saved-card"), layouts: ["full", "vietnamese"] },
	{ pair: same("rank log row", ".live-log__row"), layouts: ["full"] },
	{ pair: same("live waiting line", ".live-wait"), layouts: ["full"] },
];
const pairsFor = (
	layout: LayoutId,
	options: { edit?: boolean; viewport?: ViewportName } = {},
): GeometryPair[] => [
	...always,
	...[...(options.edit ? [] : viewOnly), ...sometimes]
		.filter(
			(entry) =>
				entry.layouts.includes(layout) &&
				// The phone grid lists saved repositories as rows, not cards.
				!(options.viewport === "phone" && entry.pair.name === "saved card"),
		)
		.map((entry) => entry.pair),
];

const viewports: ViewportName[] = ["desktop", "tablet", "phone"];
const themes: Theme[] = ["dark", "light"];

for (const mode of ["view", "edit"] as const) {
	const target: ToleranceTarget =
		mode === "view" ? "home-screen-view" : "home-screen-edit";
	for (const viewport of viewports) {
		for (const theme of themes) {
			test(`the home sample screen in ${mode} mode matches the prototype on ${viewport} in ${theme}`, async ({
				page,
			}) => {
				await compareKitScreen({
					page,
					screenId: "home",
					prototypeHash: "home",
					role: "member",
					viewport,
					theme,
					locale: "vi",
					target,
					pairs: pairsFor("full", { edit: mode === "edit", viewport }),
					prepare: {
						product: async (productPage) => {
							await settleProduct(productPage, "[data-screen-region]");
							if (mode === "edit") {
								await editProduct(productPage, "");
								// Edit mode changes a chart's room, so it draws again.
								await settleProduct(productPage, "[data-screen-region]");
							}
						},
						prototype: async (prototypePage) => {
							await settlePrototype(prototypePage);
							if (mode === "edit") await editPrototype(prototypePage);
						},
					},
				});
			});
		}
	}
}

const presets: { id: LayoutId; label: string }[] = [
	{ id: "full", label: "Đầy đủ" },
	{ id: "balanced", label: "Cân bằng" },
	{ id: "repos-first", label: "Repo trước" },
	{ id: "news-first", label: "Tin trước" },
	{ id: "minimal", label: "Tối giản" },
	{ id: "vietnamese", label: "Tiếng Việt trước" },
];

for (const preset of presets) {
	test(`the home sample screen with the ${preset.id} preset matches the prototype on desktop in dark`, async ({
		page,
	}) => {
		await compareKitScreen({
			page,
			screenId: "home",
			prototypeHash: "home",
			role: "member",
			viewport: "desktop",
			theme: "dark",
			locale: "vi",
			target: `home-screen-preset-${preset.id}`,
			pairs: pairsFor(preset.id),
			prepare: {
				product: async (productPage) => {
					await settleProduct(productPage, "[data-screen-region]");
					await editProduct(productPage, "");
					await applyPreset(productPage, preset.label);
					await settleAfterPresetProduct(productPage, "[data-screen-region]");
				},
				prototype: async (prototypePage) => {
					await settlePrototype(prototypePage);
					await editPrototype(prototypePage);
					await applyPreset(prototypePage, preset.label);
					await settleAfterPresetPrototype(prototypePage);
				},
			},
		});
	});
}
