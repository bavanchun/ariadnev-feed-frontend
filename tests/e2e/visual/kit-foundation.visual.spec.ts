import { test } from "@playwright/test";
import {
	compareWithPrototype,
	type Mask,
	type ViewportName,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import type { Locale, Theme } from "../support/prototype";
import type { ToleranceTarget } from "./tolerances";

type Section = {
	id: "themes" | "colour" | "type" | "space" | "motion" | "icons";
	locales: Locale[];
	pairs: GeometryPair[];
	masks?: Mask[];
	maskIcons?: boolean;
	settle?: string;
};

const same = (name: string, selector: string): GeometryPair => ({
	name,
	prototype: selector,
	product: selector,
});

const sections: Section[] = [
	{
		id: "themes",
		locales: ["vi", "en"],
		pairs: [
			same("theme panel", ".kit-theme"),
			same("theme summary", ".kit-theme__summary"),
			{
				name: "primary button",
				prototype: ".kit-theme .btn--primary",
				product: ".kit-theme button.bg-brand",
			},
			{
				name: "secondary button",
				prototype: ".kit-theme .btn--secondary",
				product: ".kit-theme button.bg-surface-3",
			},
			{
				name: "icon button",
				prototype: ".kit-theme .btn--icon",
				product: ".kit-theme button[aria-label]",
			},
			{
				name: "search input",
				prototype: ".kit-theme .input",
				product: ".kit-theme .ks-input",
			},
			{
				name: "chip",
				prototype: ".kit-theme .chip",
				product: ".kit-theme .ks-chip",
			},
			{
				name: "badge",
				prototype: ".kit-theme .badge",
				product: ".kit-theme .ks-badge",
			},
			{
				name: "stat value",
				prototype: ".kit-theme .stat__value",
				product: ".kit-theme .ks-stat__value",
			},
			{
				name: "delta",
				prototype: ".kit-theme .delta",
				product: ".kit-theme .ks-delta",
			},
			{
				name: "sparkline",
				prototype: ".kit-theme .sparkline",
				product: ".kit-theme .ks-sparkline",
			},
		],
	},
	{
		id: "colour",
		locales: ["vi"],
		settle: "#kit-colour .kit-token-table tbody tr",
		masks: [
			{
				reason:
					"each side documents its own helper names under the colour rules",
				hide: true,
				product: ["#kit-colour .kit-rule__body > code"],
				prototype: ["#kit-colour .kit-rule__body > code"],
			},
		],
		pairs: [
			same("palette item", ".kit-palette__item"),
			same("palette fill", ".kit-palette__fill"),
			same("token swatch", ".kit-chip-swatch"),
			same("token cell", ".kit-token-cell"),
			same("pair sample", ".kit-pair"),
			same("policy number", ".kit-rule__n"),
			{
				name: "token table",
				prototype: ".kit-token-table",
				product: ".kit-token-table",
			},
			{
				name: "verdict badge",
				prototype: ".kit-token-cell .badge",
				product: ".kit-token-cell .ks-badge",
			},
		],
	},
	{
		id: "type",
		locales: ["vi", "en"],
		pairs: [
			same("type meta", ".kit-type__meta"),
			same("type sample", ".kit-type__sample"),
			same("family sample", ".kit-family-sample"),
			same("display sample", ".kit-display-sample"),
		],
	},
	{
		id: "space",
		locales: ["vi"],
		pairs: [
			same("spacing row", ".kit-space__row"),
			same("spacing bar", ".kit-space__bar"),
			same("radius box", ".kit-radius__box"),
			same("tier", ".kit-tier"),
			same("shadow", ".kit-shadow"),
			same("hero light", ".kit-light"),
		],
	},
	{
		id: "motion",
		locales: ["vi"],
		pairs: [
			same("motion row", ".kit-motion__row"),
			same("motion track", ".kit-motion__track"),
			same("motion dot", ".kit-motion__dot"),
			{
				name: "replay button",
				prototype: "#kit-motion .btn--secondary",
				product: "#kit-motion button.bg-surface-3",
			},
		],
	},
	{
		id: "icons",
		locales: ["vi"],
		maskIcons: false,
		masks: [
			{
				reason:
					"the sentence names each side's own icon helper, so the words differ",
				hide: true,
				product: ["#kit-icons .kit-measure"],
				prototype: ["#kit-icons .kit-measure"],
			},
		],
		pairs: [
			same("icon tile", ".kit-icon"),
			same("icon name", ".kit-icon code"),
		],
	},
];

const themes: Theme[] = ["dark", "light"];
const viewportNames: ViewportName[] = ["desktop", "phone"];

for (const section of sections) {
	for (const locale of section.locales) {
		for (const theme of themes) {
			for (const viewport of viewportNames) {
				test(`kit ${section.id} matches the prototype in ${theme}, ${viewport}, ${locale}`, async ({
					page,
				}) => {
					await compareWithPrototype({
						page,
						productPath: "/kit",
						prototypeHash: "kit",
						region: `#kit-${section.id}`,
						target: `kit-${section.id}` as ToleranceTarget,
						viewport,
						theme,
						locale,
						masks: section.masks,
						maskIcons: section.maskIcons,
						pairs: section.pairs,
						settle: section.settle,
					});
				});
			}
		}
	}
}
