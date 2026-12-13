import { test } from "@playwright/test";
import { compareWithPrototype, type Mask } from "../support/compare";
import type { GeometryPair } from "../support/geometry";

// The offline page shares the layout of the prototype's error screen: the header, the actions and
// the frame of the figure. Its wording differs, so the text that differs is removed from both
// pages and the layout around it is still compared.

const themes = ["dark", "light"] as const;
const viewports = ["desktop", "phone"] as const;

type Pair = [name: string, prototype: string, product: string];
const asPairs = (pairs: Pair[]): GeometryPair[] =>
	pairs.map(([name, prototype, product]) => ({ name, prototype, product }));

const differingText: Mask = {
	reason:
		"The offline page says something else than the error screen, and the error screen adds a copy button, a support code and a details block the offline page does not have.",
	hide: true,
	product: [".sx-h1", ".sx-lead", ".sx-figure__head"],
	prototype: [
		".sx-h1",
		".sx-lead",
		".sx-figure__head",
		".sx-broken__msg",
		".sx-actions .btn--ghost",
		".sx-details",
		".sx-copy > .t-caption",
		".sx-foot",
		".sx-proto",
	],
};

const pairs = asPairs([
	["header", ".wi-head", ".wi-head"],
	["brand", ".wi-head .brand", ".wi-head .brand"],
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
	["figure frame", ".sx-broken__frame", ".sx-broken__frame"],
]);

for (const viewport of viewports) {
	for (const theme of themes) {
		test(`the offline page matches the prototype's error screen layout in ${theme} at ${viewport}`, async ({
			page,
		}) => {
			await compareWithPrototype({
				page,
				productPath: "/offline",
				prototypeHash: "no-such-route",
				region: ".sx",
				viewport,
				theme,
				locale: "vi",
				target: "pwa-offline",
				pairs,
				masks: [differingText],
				// The prototype shows its error screen when a screen throws while it renders.
				prepare: {
					prototype: async (prototypePage) => {
						await prototypePage.evaluate(() => {
							const app = (
								window as unknown as {
									AVApp: { register: (definition: object) => void };
								}
							).AVApp;
							app.register({
								id: "offline-layout-probe",
								match: "offline-layout-probe",
								layout: "bare",
								access: "any",
								titleKey: "route.kit",
								render: () => {
									throw new Error("Sample render error");
								},
							});
							window.location.hash = "#offline-layout-probe";
						});
						await prototypePage.locator(".sx-details").waitFor();
					},
				},
			});
		});
	}
}
