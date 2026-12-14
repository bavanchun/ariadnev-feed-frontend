import { test } from "@playwright/test";
import type { ViewportName } from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import { compareKitScreen } from "../support/kit-screen";
import type { ToleranceTarget } from "../visual/tolerances";
import { revealCharts, waitForScreenSettled } from "./support/settled";

// The populated design of each member screen, shown by its kit entry, against the same prototype
// screen with the member's session: the whole screen region, nothing clipped for data.

const themes = ["dark", "light"] as const;
const viewports: ViewportName[] = ["desktop", "phone"];

type Pair = [name: string, prototype: string, product: string];
const asPairs = (pairs: Pair[]): GeometryPair[] =>
	pairs.map(([name, prototype, product]) => ({ name, prototype, product }));
const same = (name: string, selector: string): Pair => [
	name,
	selector,
	selector,
];

type Screen = {
	id: string;
	hash: string;
	target: ToleranceTarget;
	/** A selector that exists only once the screen's own content is drawn. */
	leaf: string;
	pairs: Pair[];
	/** Pairs that exist only in one layout: the wide table, the compact phone list. */
	/** The screen draws charts that wait to be seen. */
	charts?: boolean;
	desktop?: Pair[];
	phone?: Pair[];
	/** A part of the product the prototype does not have, taken out of the product page only. */
	hideInProduct?: string;
};

const frame: Pair[] = [
	same("page header", ".page-header"),
	same("page title", ".page-header h1"),
];

const fieldPairs: Pair[] = [
	["field", ".field", ".av-field"],
	["input", ".field .input", ".av-field .av-input"],
];
const listRow: Pair = ["list row", ".list-item", ".list-row"];

const screens: Screen[] = [
	{
		id: "saved",
		hash: "saved",
		target: "saved-screen",
		leaf: ".acc-repo-link",
		pairs: [
			...frame,
			same("toolbar", ".acc-toolbar"),
			same("result bar", ".acc-resultbar"),
			same("repo link", ".acc-repo-link"),
			same("row checkbox", ".acc-hit"),
		],
		desktop: [
			["table", ".acc-table", ".acc-table-wrap .table"],
			same("repo cell", ".acc-cell-repo"),
		],
		phone: [
			same("compact list", ".acc-compact"),
			same("compact row", ".acc-compact__row"),
			same("compact meta", ".acc-compact__meta"),
		],
	},
	{
		id: "collection",
		hash: "collection-local-ai",
		target: "collection-screen",
		leaf: ".acc-order__item",
		charts: true,
		pairs: [
			...frame,
			same("breadcrumbs", ".breadcrumbs"),
			same("meta", ".acc-coll__meta"),
			same("header buttons", ".page-header__actions button"),
			same("panel", ".acc-panel"),
			same("panel head", ".acc-panel__head"),
			same("growth stats", ".acc-kv--stats"),
			same("charts", ".acc-growth__charts"),
			same("figure", ".acc-figure"),
			same("order list", ".acc-order"),
			same("order row", ".acc-order__item"),
			same("order handle", ".acc-handle"),
			same("order main", ".acc-order__main"),
			same("order stats", ".acc-order__stats"),
		],
	},
	{
		id: "account-api-keys",
		hash: "account-keys",
		target: "account-api-keys-screen",
		leaf: ".acc-key",
		charts: true,
		pairs: [
			...frame,
			same("account tabs", ".acc-subnav .tab"),
			same("panel", ".acc-panel"),
			same("panel head", ".acc-panel__head"),
			same("key row", ".acc-key"),
			same("key name", ".acc-key__name"),
			same("key mask", ".acc-key__mask"),
			same("key scopes", ".acc-key__scopes"),
			same("key meta", ".acc-key__meta"),
			same("key usage", ".acc-key__usage"),
			same("key actions", ".acc-key__actions"),
			same("usage stats", ".acc-kv--stats"),
			[
				"header button",
				".page-header__actions .btn",
				".page-header__actions [data-variant]",
			],
		],
	},
	{
		id: "account-ai",
		hash: "account-ai",
		target: "account-ai-screen",
		leaf: ".acc-ai__item",
		pairs: [
			...frame,
			same("account tabs", ".acc-subnav .tab"),
			same("banner", ".acc-panels > .banner"),
			same("panel", ".acc-panel"),
			same("provider row", ".acc-ai__row"),
			same("provider mark", ".acc-mono-mark"),
			same("provider title", ".acc-ai__title"),
			same("provider meta", ".acc-ai__meta"),
			same("provider actions", ".acc-ai__actions"),
			same("test note", ".acc-test"),
			same("setting row", ".acc-row"),
			same("endpoint panel", ".acc-ssrf"),
			same("endpoint examples", ".acc-ssrf-demo"),
		],
	},
	{
		id: "account-privacy",
		hash: "account-privacy",
		target: "account-privacy-screen",
		leaf: ".acc-modes",
		pairs: [
			...frame,
			same("account tabs", ".acc-subnav .tab"),
			same("panel", ".acc-panel"),
			same("panel head", ".acc-panel__head"),
			same("panel title", ".acc-panel__title"),
			same("modes", ".acc-modes"),
			same("mode row", ".acc-modes__item"),
			same("facts", ".acc-kv"),
			same("terms", ".acc-terms"),
			same("terms group", ".acc-terms__group"),
			same("choices", ".acc-choices"),
			same("export list", ".acc-cols"),
			same("danger panel", ".acc-panel--danger"),
		],
		desktop: [same("history table", ".acc-history")],
		phone: [same("history cards", ".acc-hcards")],
	},
	{
		id: "import-stars",
		hash: "import-stars",
		target: "import-stars-screen",
		leaf: ".acc-steps",
		pairs: [
			...frame,
			same("steps", ".acc-steps"),
			same("step", ".acc-steps__item"),
			same("step mark", ".acc-steps__mark"),
			same("import card", ".acc-import__card"),
			same("card heading", ".acc-import__card h2"),
			same("scope list", ".acc-bullets"),
			same("linked account", ".acc-linked"),
			[
				"start button",
				".acc-import__card .btn",
				".acc-import__card [data-variant]",
			],
		],
	},
	{
		id: "collections",
		hash: "collections",
		target: "collections-screen",
		leaf: ".acc-coll-card",
		pairs: [
			...frame,
			same("grid", ".acc-coll-grid"),
			same("collection card", ".acc-coll-card"),
			same("card name", ".acc-coll-card__name"),
			same("card repos", ".acc-coll-card__repos"),
			same("card foot", ".acc-coll-card__foot"),
			same("card description", ".acc-clamp"),
			same("week gain", ".acc-coll-card__week"),
			["card menu", ".acc-coll-card__head .btn", ".acc-coll-card__head button"],
			[
				"header buttons",
				".page-header__actions .btn",
				".page-header__actions [data-variant]",
			],
		],
	},
	{
		id: "account-preferences",
		hash: "account-prefs",
		target: "account-preferences-screen",
		leaf: "#acc-sec-notifications",
		hideInProduct: "#acc-sec-layout",
		pairs: [
			...frame,
			same("account tabs", ".acc-subnav .tab"),
			same("panel", ".acc-panel"),
			same("panel head", ".acc-panel__head"),
			same("panel title", ".acc-panel__title"),
			same("setting row", ".acc-row"),
			same("row label", ".acc-row__label"),
			["filter group", ".fieldset", ".acc-fieldset"],
			["chip", ".chip", ".av-chip"],
			same("digest grid", ".acc-digest-grid"),
			same("next digest", ".acc-next"),
			["categories table", ".acc-cats", ".acc-cats-wrap table"],
			same("category row", ".acc-cat"),
			same("category icon", ".acc-cat__icon"),
			same("security note", "#acc-cat-lock"),
		],
	},
	{
		id: "account",
		hash: "account",
		target: "account-screen",
		leaf: ".acc-profile",
		pairs: [
			...frame,
			same("account tabs", ".acc-subnav .tab"),
			same("panel", ".acc-panel"),
			same("panel head", ".acc-panel__head"),
			same("panel title", ".acc-panel__title"),
			same("panel body", ".acc-panel__body"),
			same("avatar column", ".acc-profile__id"),
			...fieldPairs,
			same("email row", ".acc-email"),
			["form buttons", ".acc-profile .btn", ".acc-profile [data-variant]"],
			listRow,
			same("method icon", ".acc-method__icon"),
			same("pointer text", "p.t-sm.t-muted"),
		],
	},
	{
		id: "notifications",
		hash: "notifications",
		target: "notifications-screen",
		leaf: ".acc-nrow",
		pairs: [
			...frame,
			same("account tabs", ".acc-subnav .tab"),
			["filter tabs", '[role="tablist"] .tab', '[role="tablist"] .av-tab'],
			same("day heading", ".acc-ngroup__title"),
			same("list card", ".acc-nlist"),
			same("notification row", ".acc-nrow"),
			same("row icon", ".acc-nrow__icon"),
			same("row title", ".acc-nrow__title"),
		],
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
					prototypeHash: screen.hash,
					role: "member",
					viewport,
					theme,
					locale: "vi",
					target: screen.target,
					pairs: asPairs([
						...screen.pairs,
						...((viewport === "phone" ? screen.phone : screen.desktop) ?? []),
					]),
					prepare: {
						product: async (productPage) => {
							await waitForScreenSettled(productPage, screen.leaf);
							// The device-only layout reset has no counterpart in the prototype.
							if (screen.hideInProduct) {
								await productPage
									.locator(screen.hideInProduct)
									.evaluate((node) => node.remove());
							}
							if (screen.charts) await revealCharts(productPage);
						},
						prototype: async (prototypePage) => {
							await waitForScreenSettled(prototypePage, screen.leaf);
							if (screen.charts) await revealCharts(prototypePage);
						},
					},
				});
			});
		}
	}
}
