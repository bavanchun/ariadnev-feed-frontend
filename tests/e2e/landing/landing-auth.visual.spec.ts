import { test } from "@playwright/test";
import {
	compareWithPrototype,
	type Mask,
	type ViewportName,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import type { Locale } from "../support/prototype";
import type { ToleranceTarget } from "../visual/tolerances";

// The landing page's static sections and the auth pages' headings, product against the same
// prototype screen. A part that holds data or an illustration is hidden on both sides, and the
// reason is on the mask, so the layout around it is still compared.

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

const button = (selector: string): Pair[] => [
	[`${selector} button`, `${selector} .btn`, `${selector} [data-variant]`],
];

type Section = {
	target: ToleranceTarget;
	region: string;
	pairs: Pair[];
	masks?: (Mask & { hideOnPhone?: boolean })[];
	locales: Locale[];
};

const sections: Section[] = [
	{
		target: "landing-header",
		region: ".wi-head",
		locales: ["vi"],
		pairs: [same("header", ".wi-head"), same("brand", ".wi-head .brand")],
	},
	{
		target: "landing-hero",
		region: ".wl-hero__top",
		locales: ["vi", "en"],
		pairs: [
			same("hero heading", ".wl-h1"),
			same("hero lead", ".wl-hero__lead"),
			...button(".wl-hero__act .wl-cta"),
		],
	},
	{
		target: "landing-how",
		region: "#wl-how",
		locales: ["vi"],
		pairs: [
			same("heading", "#wl-how .wl-h2"),
			same("lead", "#wl-how .wl-lead"),
		],
		masks: [
			{
				reason:
					"The worked example is sample data and the public page shows none (CORE-10): the product draws an illustration there. The example is compared through the kit's landing screen.",
				hide: true,
				product: [".wl-ill__label", ".wl-eq", ".wl-flow", ".wl-run"],
				prototype: [".wl-eq", ".wl-eq__split", ".wl-flow", ".wl-run"],
			},
		],
	},
	{
		target: "landing-feed-text",
		region: ".wl-feed .wl-split__text",
		locales: ["vi"],
		pairs: [
			same("heading", "#wl-feed .wl-h2"),
			same("lead", "#wl-feed .wl-lead"),
		],
	},
	{
		target: "landing-home-text",
		region: ".wl-home__bento",
		locales: ["vi"],
		pairs: [
			same("heading", "#wl-home-h"),
			same("body", ".wl-home__bento .wl-body"),
		],
		masks: [
			{
				reason:
					"The grid holds an illustration with placeholder bars where the prototype shows tile figures. On a phone its tiles take their height from their content, which differs, so it is removed from both pages.",
				hideOnPhone: true,
				product: [".wl-mini"],
				prototype: [".wl-mini"],
			},
			{
				reason:
					"The caption says the preview is an illustration; the prototype's says it is sample data.",
				hide: true,
				product: [".wl-caption"],
				prototype: [".wl-caption"],
			},
		],
	},
	{
		target: "landing-agents-text",
		region: ".wl-agents__text",
		locales: ["vi"],
		pairs: [
			same("heading", "#wl-agents-h"),
			same("lead", ".wl-agents__text .wl-lead"),
		],
	},
	{
		target: "landing-privacy",
		region: "#wl-privacy",
		locales: ["vi"],
		pairs: [
			same("heading", "#wl-privacy .wl-h2"),
			same("lead", "#wl-privacy .wl-lead"),
		],
	},
	{
		target: "landing-close",
		region: ".wl-field--close",
		locales: ["vi", "en"],
		pairs: [same("heading", ".wl-close__h"), same("lead", ".wl-field__lead")],
	},
	{
		target: "landing-footer",
		region: ".wl-foot",
		locales: ["vi"],
		pairs: [same("footer", ".wl-foot"), same("column heading", ".wl-foot__h")],
		masks: [
			{
				reason:
					"The prototype adds a line saying every figure is sample data; the product has none.",
				hide: true,
				product: [],
				prototype: [".wl-foot__base > .wl-caption:first-child"],
			},
		],
	},
];

for (const section of sections) {
	for (const viewport of viewports) {
		for (const theme of themes) {
			for (const locale of section.locales) {
				test(`landing ${section.target} matches the prototype in ${theme} at ${viewport} in ${locale}`, async ({
					page,
				}) => {
					await compareWithPrototype({
						page,
						productPath: "/",
						prototypeHash: "welcome",
						region: section.region,
						viewport,
						theme,
						locale,
						target: section.target,
						pairs: asPairs(section.pairs),
						masks: section.masks?.map(({ hideOnPhone, ...mask }) => ({
							...mask,
							hide: mask.hide || (hideOnPhone && viewport === "phone"),
						})),
						// The sticky header would be drawn over the sections in a full-page capture.
						prepare: {
							product: async (productPage) => {
								await productPage.addStyleTag({
									content: ".wi-head--sticky { position: static !important; }",
								});
							},
							prototype: async (prototypePage) => {
								await prototypePage.addStyleTag({
									content: ".wi-head--sticky { position: static !important; }",
								});
							},
						},
					});
				});
			}
		}
	}
}

// The auth pages: the heading block and the card's own frame. The card's content differs by
// design (the product shows what exists today), so only its frame style is compared.
const authPages = [
	["sign-in", "sign-in"],
	["sign-up", "sign-up"],
	["check-email", "check-email"],
	["forgot-password", "forgot-password"],
	["reset-password", "reset-password?token=sample-reset"],
] as const;

for (const [path, hash] of authPages) {
	for (const viewport of viewports) {
		for (const theme of themes) {
			test(`the ${path} heading matches the prototype in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				await compareWithPrototype({
					page,
					productPath:
						path === "reset-password"
							? `${path}?token=sample-reset`
							: `/${path}`,
					prototypeHash: hash,
					region:
						path === "sign-in" || path === "sign-up" ? ".au-head" : ".au-h1",
					viewport,
					theme,
					locale: "vi",
					target: "auth-heading",
					pairs: asPairs([
						same("heading", ".au-h1"),
						...(path === "sign-in" || path === "sign-up"
							? [same("subtitle", ".au-sub")]
							: []),
					]),
				});
			});
		}
	}
}
