import { expect, test } from "@playwright/test";
import { compareWithPrototype, type ViewportName } from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import { waitForHydration } from "../support/hydration";
import type { Locale, Theme } from "../support/prototype";

const same = (name: string, selector: string): GeometryPair => ({
	name,
	prototype: selector,
	product: selector,
});

const pairs: GeometryPair[] = [
	same("sparkline card", ".kit-sparks > *"),
	same("sparkline", ".kit-sparks svg.sparkline"),
	same("chart frame", "#kit-charts .chart"),
	same("chart plot", ".chart__plot"),
	same("chart legend", ".chart__legend"),
	{
		name: "legend swatch",
		prototype: ".chart__legend .swatch",
		product: ".chart__legend .chart__swatch",
	},
	same("horizontal bar row", ".hbar"),
	same("horizontal bar track", ".hbar__track"),
	same("horizontal bar value", ".hbar__value"),
	same("donut figure", ".donut__figure"),
	same("donut centre value", ".donut__value"),
	same("donut centre label", ".donut__label"),
	{
		name: "donut legend row",
		prototype: ".donut__legend li",
		product: ".donut__legend li .donut__row",
	},
	same("heatmap legend", ".heatmap__legend"),
];

// Every chart that is not on the first screen waits for its entrance until it is seen, and the
// prototype redraws at the measured width a frame after load. The product page is scrolled
// through so each chart has played, and both sides get two frames to settle.
const frames = (page: import("@playwright/test").Page) =>
	page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
			),
	);

const prepare = {
	product: async (page: import("@playwright/test").Page) => {
		// A chart decides whether to wait for its entrance when React attaches, so the page is
		// scrolled through only after that.
		await waitForHydration(page);
		const charts = page.locator("#kit-charts .chart");
		for (let index = 0; index < (await charts.count()); index++) {
			await charts.nth(index).scrollIntoViewIfNeeded();
			// A chart plays when the browser renders a frame with it on screen. Scrolling on at once
			// could pass it by between two frames, and it would then wait for ever.
			await expect(charts.nth(index)).not.toHaveAttribute(
				"data-entrance",
				"pending",
			);
		}
		await page
			.locator('#kit-charts .chart[data-entrance="pending"]')
			.waitFor({ state: "detached" });
		await page.evaluate(() => {
			// Only the charts: other kit sections hold looping animations that cannot finish.
			const section = document.querySelector("#kit-charts");
			for (const animation of section?.getAnimations({ subtree: true }) ?? [])
				animation.finish();
		});
		await frames(page);
	},
	prototype: frames,
};

const themes: Theme[] = ["dark", "light"];
const viewports: ViewportName[] = ["desktop", "phone"];
const locales: Locale[] = ["vi", "en"];

for (const locale of locales) {
	for (const theme of themes) {
		for (const viewport of viewports) {
			test(`kit charts match the prototype in ${theme}, ${viewport}, ${locale}`, async ({
				page,
			}) => {
				await compareWithPrototype({
					page,
					productPath: "/kit",
					prototypeHash: "kit",
					region: "#kit-charts",
					target: "kit-charts",
					viewport,
					theme,
					locale,
					pairs,
					prepare,
				});
			});
		}
	}
}
