import type { Page } from "@playwright/test";
import { test } from "@playwright/test";
import {
	compareWithPrototype,
	type Mask,
	type ViewportName,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import { compareKitScreen } from "../support/kit-screen";
import type { ToleranceTarget } from "../visual/tolerances";

const themes = ["dark", "light"] as const;

type Pair = [name: string, prototype: string, product: string];
const asPairs = (pairs: Pair[]): GeometryPair[] =>
	pairs.map(([name, prototype, product]) => ({ name, prototype, product }));

// The shell on /kit against the prototype's #kit with its own chrome shown. Only the viewport is
// captured: the bars are fixed or sticky and the sidebar fills the viewport's height.
type Part = {
	target: ToleranceTarget;
	region: string;
	viewports: ViewportName[];
	pairs: (viewport: ViewportName) => Pair[];
	prepare?: {
		product?: (page: Page) => Promise<void>;
		prototype?: (page: Page) => Promise<void>;
	};
};

const topbarPairs = (viewport: ViewportName): Pair[] => [
	["top bar", ".topbar", ".topbar"],
	["brand", ".brand", ".brand"],
	["end cluster", ".topbar__end", ".topbar__end"],
	["locale switch", ".locale-switch", ".locale-switch"],
	...(viewport === "phone"
		? []
		: ([
				["search trigger", ".search-trigger", ".search-trigger"],
				[
					"sign-in button",
					".topbar__end .btn--ghost.btn--sm",
					'.topbar__end [data-variant="ghost"]',
				],
			] as Pair[])),
	[
		"get-started button",
		".topbar__end .btn--primary",
		'.topbar__end [data-variant="primary"]',
	],
];

const sidebarPairs: Pair[] = [
	["sidebar", ".sidebar", ".sidebar"],
	["nav group", ".nav-group", ".nav-group"],
	[
		"nav items",
		".nav-item:not([aria-current])",
		".nav-item:not([aria-current])",
	],
	["active nav item", '.nav-item[aria-current="page"]', ".nav-indicator"],
	["sidebar footer", ".sidebar__footer", ".sidebar__footer"],
];

const parts: Part[] = [
	{
		target: "shell-topbar",
		region: ".topbar",
		viewports: ["desktop", "tablet", "phone"],
		pairs: topbarPairs,
	},
	{
		target: "shell-sidebar",
		region: ".sidebar",
		viewports: ["desktop"],
		pairs: () => sidebarPairs,
	},
	// Under 1100 px the sidebar is the rail, which has no label column.
	{
		target: "shell-rail",
		region: ".sidebar",
		viewports: ["tablet"],
		pairs: () => sidebarPairs,
	},
	{
		target: "shell-tabbar",
		region: ".tabbar",
		viewports: ["phone"],
		pairs: () => [
			["tab bar", ".tabbar", ".tabbar"],
			["tab items", ".tabbar__item", ".tabbar__item"],
		],
	},
];

// A prototype route that does not exist yet lands on its 404; for the kit the active item is the UI kit.
for (const part of parts) {
	for (const viewport of part.viewports) {
		for (const theme of themes) {
			test(`the ${part.target} matches the prototype in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				await compareWithPrototype({
					page,
					productPath: "/kit",
					prototypeHash: "kit",
					region: part.region,
					viewport,
					theme,
					locale: "vi",
					target: part.target,
					showChrome: true,
					viewportOnly: true,
					pairs: asPairs(part.pairs(viewport)),
					prepare: part.prepare,
				});
			});
		}
	}
}

// The rail the visitor chose on a wide screen: both pages press their own toggle.
for (const theme of themes) {
	test(`the sidebar collapsed by the visitor matches the prototype in ${theme}`, async ({
		page,
	}) => {
		await compareWithPrototype({
			page,
			productPath: "/kit",
			prototypeHash: "kit",
			region: ".sidebar",
			viewport: "desktop",
			theme,
			locale: "vi",
			target: "shell-rail",
			showChrome: true,
			viewportOnly: true,
			pairs: asPairs(sidebarPairs),
			prepare: {
				product: async (productPage) => {
					await productPage.locator(".rail-toggle").click();
					await productPage.locator(".shell.is-rail").waitFor();
				},
				prototype: async (prototypePage) => {
					await prototypePage.locator(".rail-toggle").click();
					await prototypePage.locator(".shell.is-rail").waitFor();
				},
			},
		});
	});
}

for (const viewport of ["desktop", "phone"] as const) {
	for (const theme of themes) {
		test(`the page header matches the prototype in ${theme} at ${viewport}`, async ({
			page,
		}) => {
			await compareWithPrototype({
				page,
				productPath: "/kit",
				prototypeHash: "kit",
				region: ".page-header",
				viewport,
				theme,
				locale: "vi",
				target: "shell-page-header",
				pairs: asPairs([
					["page header", ".page-header", ".page-header"],
					["text column", ".page-header__text", ".page-header__text"],
					["title", ".page-header h1", ".page-header h1"],
					["lead", ".page-header .t-lead", ".page-header .t-lead"],
					["actions", ".page-header__actions", ".page-header__actions"],
				]),
			});
		});
	}
}

// Parts of the prototype's system screens that exist only in the prototype: its sample-data note
// and the shortcut that signs in as an admin.
const prototypeOnly: Mask = {
	reason:
		"the prototype's own sample-data note and admin shortcut, which the product does not have",
	hide: true,
	product: [],
	prototype: [".sx-foot", ".sx-proto"],
};

const sysPairs = asPairs([
	["system screen", ".sx", ".sx"],
	["header", ".wi-head", ".wi-head"],
	["brand", ".wi-head .brand", ".wi-head .brand"],
	["body", ".sx-body", ".sx-body"],
	["copy column", ".sx-copy", ".sx-copy"],
	["title", ".sx-h1", ".sx-h1"],
	["lead", ".sx-lead", ".sx-lead"],
	["actions", ".sx-actions", ".sx-actions"],
	[
		"primary action",
		".sx-actions .btn--primary",
		'.sx-actions [data-variant="primary"]',
	],
	[
		"secondary action",
		".sx-actions .btn--secondary",
		'.sx-actions [data-variant="secondary"]',
	],
	["figure", ".sx-figure", ".sx-figure"],
	["figure head", ".sx-figure__head", ".sx-figure__head"],
]);

for (const viewport of ["desktop", "phone"] as const) {
	for (const theme of themes) {
		test(`the 404 page matches the prototype's unknown route in ${theme} at ${viewport}`, async ({
			page,
		}) => {
			await compareWithPrototype({
				page,
				productPath: "/qwxz-qwxz-qwxz-qwxz",
				prototypeHash: "qwxz-qwxz-qwxz-qwxz",
				region: ".sx",
				viewport,
				theme,
				locale: "vi",
				target: "shell-not-found",
				pairs: [
					...sysPairs,
					...asPairs([
						["suggestions", ".sx-suggest", ".sx-suggest"],
						["suggestion links", ".sx-suggest a", ".sx-suggest a"],
					]),
				],
				masks: [prototypeOnly],
			});
		});

		test(`the 403 screen matches the prototype in ${theme} at ${viewport}`, async ({
			page,
		}) => {
			await compareKitScreen({
				page,
				screenId: "forbidden",
				prototypeHash: "admin",
				role: "guest",
				viewport,
				theme,
				locale: "vi",
				target: "shell-forbidden",
				pairs: [
					...sysPairs,
					...asPairs([["locked rows", ".sx-locked__row", ".sx-locked__row"]]),
				],
				mask: [prototypeOnly],
			});
		});

		test(`the error screen matches the prototype in ${theme} at ${viewport}`, async ({
			page,
		}) => {
			await compareKitScreen({
				page,
				screenId: "error",
				prototypeHash: "no-such-route",
				role: "guest",
				viewport,
				theme,
				locale: "vi",
				target: "shell-error",
				pairs: [
					...sysPairs,
					...asPairs([
						["broken frame", ".sx-broken__frame", ".sx-broken__frame"],
					]),
				],
				mask: [prototypeOnly],
				// The prototype shows its error screen when a screen throws while it renders, so a
				// screen that throws is registered and opened.
				prepare: {
					prototype: async (prototypePage) => {
						await prototypePage.evaluate(() => {
							const app = (
								window as unknown as {
									AVApp: { register: (def: object) => void };
								}
							).AVApp;
							app.register({
								id: "shell-render-failure-probe",
								match: "shell-render-failure-probe",
								layout: "bare",
								access: "any",
								titleKey: "route.kit",
								render: () => {
									throw new Error("Sample render error");
								},
							});
							window.location.hash = "#shell-render-failure-probe";
						});
						await prototypePage.locator(".sx-details").waitFor();
					},
				},
			});
		});
	}
}
