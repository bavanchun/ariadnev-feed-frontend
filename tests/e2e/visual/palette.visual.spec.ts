import { type Page, test } from "@playwright/test";
import { compareWithPrototype, viewports } from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import type { Locale, Theme } from "../support/prototype";

// The command palette over the kit with an empty query, against the prototype's palette opened
// the same way, across the whole viewport. The page behind is hidden on both sides so only the
// backdrop and the panel are compared.

const themes: Theme[] = ["dark", "light"];
const locales: Locale[] = ["vi", "en"];

const pairs: GeometryPair[] = [
	{
		name: "panel",
		prototype: "dialog.palette",
		product: "[data-palette-dialog]",
	},
	{
		name: "search row",
		prototype: ".palette__search",
		product: ".palette__search",
	},
	{
		name: "input",
		prototype: ".palette__input",
		product: ".palette__input",
	},
	{
		name: "group labels",
		prototype: ".palette__group-label",
		product: ".palette__group-label",
	},
	{ name: "items", prototype: ".palette__item", product: ".palette__item" },
	{
		name: "item labels",
		prototype: ".palette__item-label",
		product: ".palette__item-label",
	},
	{
		name: "item paths",
		prototype: ".palette__item-sub",
		product: ".palette__item-sub",
	},
	{
		name: "footer",
		prototype: ".palette__footer",
		product: ".palette__footer",
	},
];

const hideBehind = {
	product: ".app, .kit-frame { display: none !important; }",
	prototype: "#av-root { display: none !important; }",
};
const heldToViewport =
	"html, body { height: 100% !important; overflow: hidden !important; }";

/** Waits for every finite transition and animation the opening started to run to its end. */
async function untilSettled(page: Page): Promise<void> {
	await page.evaluate(() =>
		Promise.all(
			document
				.getAnimations()
				.filter(
					(animation) =>
						animation.effect?.getComputedTiming().iterations !==
						Number.POSITIVE_INFINITY,
				)
				.map((animation) => animation.finished),
		),
	);
}

for (const locale of locales) {
	for (const theme of themes) {
		for (const viewport of ["desktop", "phone"] as const) {
			test(`the palette matches the prototype in ${theme}, ${viewport}, ${locale}`, async ({
				page,
			}) => {
				const size = viewports[viewport];
				await compareWithPrototype({
					page,
					productPath: "/kit",
					prototypeHash: "kit",
					region: { x: 0, y: 0, width: size.width, height: size.height },
					ready: "h1",
					target: "palette-empty",
					viewport,
					theme,
					locale,
					pairs,
					masks: [
						{
							// The prototype lists a page by its hash (#rankings), the product by its path
							// (/rankings). The text differs by design; the line's box is still compared.
							reason: "page address under each page label",
							product: [".palette__item-sub"],
							prototype: [".palette__item-sub"],
						},
					],
					prepare: {
						product: async (target) => {
							await target.keyboard.press("Control+K");
							await target
								.locator(".palette-popup:not([data-starting-style])")
								.waitFor({ state: "visible" });
							await untilSettled(target);
							await target.addStyleTag({
								content: `${hideBehind.product}\n${heldToViewport}`,
							});
						},
						prototype: async (target) => {
							await target.keyboard.press("Control+K");
							await target
								.locator("dialog.palette[open]")
								.waitFor({ state: "visible" });
							await untilSettled(target);
							await target.addStyleTag({
								content: `${hideBehind.prototype}\n${heldToViewport}`,
							});
						},
					},
				});
			});
		}
	}
}
