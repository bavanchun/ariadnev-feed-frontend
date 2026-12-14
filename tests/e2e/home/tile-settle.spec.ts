import { expect, type Page, test } from "@playwright/test";
import { viewports } from "../support/compare";
import { waitForHydration } from "../support/hydration";
import { readyKitScreen } from "../support/kit-screen";
import { editProduct, settleProduct } from "./support";

// A tile counts the rows and bars that fit by the room it has, and that room depends on how tall
// the tile grows in edit mode. It must be the same whether the board was drawn at this width or
// had a different one in between (a window resized, a device turned): the final width decides,
// not the widths it went through.

/** How many rows and bars each tile that draws any shows, in a form that reads back as text. */
async function counts(page: Page): Promise<string> {
	return page.evaluate(() =>
		[...document.querySelectorAll<HTMLElement>(".bento-tile")]
			.map((tile) => {
				const rows = tile.querySelectorAll(".tile-row").length;
				const bars = tile.querySelectorAll(".hbar").length;
				return rows || bars
					? `${tile.dataset.id}: ${rows} rows, ${bars} bars`
					: "";
			})
			.filter(Boolean)
			.join("; "),
	);
}

/** Waits until the counts stay the same for ten frames in a row, and returns them. */
async function settledCounts(page: Page): Promise<string> {
	await page.waitForFunction(
		() =>
			new Promise<boolean>((done) => {
				const read = () =>
					[...document.querySelectorAll<HTMLElement>(".bento-tile")]
						.map(
							(tile) =>
								tile.querySelectorAll(".tile-row").length +
								tile.querySelectorAll(".hbar").length,
						)
						.join(",");
				let last = read();
				let same = 0;
				const frame = () => {
					const now = read();
					same = now === last ? same + 1 : 0;
					last = now;
					if (same >= 10) done(true);
					else requestAnimationFrame(frame);
				};
				requestAnimationFrame(frame);
			}),
	);
	return counts(page);
}

for (const viewport of ["desktop", "tablet"] as const) {
	test(`the home tiles keep their rows after the width goes to nothing and back on ${viewport}`, async ({
		page,
	}) => {
		await page.setViewportSize(viewports[viewport]);
		await page.goto("/kit/screens/home");
		await waitForHydration(page);
		// The kit screen loads lazily and hydrates after the page; a click before then is lost.
		await page.locator(readyKitScreen).waitFor({ state: "attached" });
		await page.evaluate(() => document.fonts.ready);
		await settleProduct(page, "[data-screen-region]");
		await editProduct(page, "");
		await settleProduct(page, "[data-screen-region]");
		const drawn = await settledCounts(page);
		expect(drawn).not.toBe("");

		await page.setViewportSize({ width: 1, height: 1 });
		await page.evaluate(
			() =>
				new Promise<void>((done) =>
					requestAnimationFrame(() => requestAnimationFrame(() => done())),
				),
		);
		await page.setViewportSize(viewports[viewport]);
		expect(await settledCounts(page)).toBe(drawn);
	});
}
