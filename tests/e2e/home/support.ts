import type { Page } from "@playwright/test";

// Steps the home comparisons share. Each runs on one page after both are ready and before the
// screenshot (the `prepare` hook of the comparison helpers). Only the prototype is ever drawn
// again, because it measures its tiles once per render; the product is captured once, after its
// own tiles, charts and animations are done, with no fixed delay.

/** Opens edit mode the way the screen's own control does: the Edit button, or on a phone its menu. */
async function openEditMode(page: Page, scope: string) {
	const edit = page.locator(`${scope} .core-home__edit`.trim());
	if (await edit.isVisible()) {
		await edit.click();
	} else {
		await page.locator(`${scope} .core-home__more`.trim()).click();
		await page.getByRole("menuitem", { name: /Sửa bố cục/ }).click();
	}
	await page.locator(".bento.is-editing").waitFor({ state: "visible" });
}

/**
 * A full-page capture resizes the window while it is taken, and the prototype's board draws its
 * tiles again for the new size, so its bars grow again under the capture. Giving the window the
 * page's full height first lets any such redraw happen now, and the capture then changes nothing.
 * Both pages get it, so the comparison stays symmetric.
 */
async function fitWindowToPage(page: Page) {
	const size = page.viewportSize();
	const height = await page.evaluate(
		() => document.documentElement.scrollHeight,
	);
	if (size) await page.setViewportSize({ width: size.width, height });
}

/**
 * The product: waits for the tile bodies to be drawn, then scrolls each chart into view so its
 * entrance has run (a chart below the fold waits to be seen) and returns to the top.
 */
export async function settleProduct(page: Page, scope: string) {
	await page
		.locator(`${scope} .bento-tile .tile-content > *`)
		.first()
		.waitFor();
	const charts = page.locator(`${scope} [data-entrance]`);
	for (let i = 0; i < (await charts.count()); i++) {
		const chart = charts.nth(i);
		await chart.scrollIntoViewIfNeeded();
		// The entrance starts when the observer sees the chart on screen; wait for that before
		// moving on, or a quick scroll away leaves it waiting.
		await page.waitForFunction(
			(element) => element?.getAttribute("data-entrance") !== "pending",
			await chart.elementHandle(),
		);
	}
	await fitWindowToPage(page);
	// Tiles settle their height one frame after they are drawn.
	await page.evaluate(
		() =>
			new Promise<void>((done) =>
				requestAnimationFrame(() => requestAnimationFrame(() => done())),
			),
	);
	// Let what runs inside the screen finish; loops elsewhere on a page never do.
	await page.evaluate(async (selector) => {
		window.scrollTo(0, 0);
		const root = document.querySelector(selector);
		await Promise.allSettled(
			document
				.getAnimations()
				.filter((animation) => {
					const target = (animation.effect as KeyframeEffect | null)?.target;
					return (
						target &&
						root?.contains(target) &&
						Number.isFinite(animation.effect?.getComputedTiming().endTime)
					);
				})
				.map((animation) => animation.finished),
		);
	}, scope);
}

export async function editProduct(page: Page, scope: string) {
	await openEditMode(page, scope);
	// Tiles settle their height one frame after edit mode changes their room.
	await page.evaluate(
		() =>
			new Promise<void>((done) =>
				requestAnimationFrame(() => requestAnimationFrame(() => done())),
			),
	);
}

/** The prototype shows a skeleton for its first fetch, then the tiles. */
export async function settlePrototype(page: Page) {
	await page.locator(".core-bento .bento-tile .tile").first().waitFor();
	await prototypeAtRest(page);
}

/**
 * Waits until the prototype has drawn everything for the size it will be captured at: the
 * window is given the page's full height, then two frames pass and every bar that grew when a
 * tile was drawn has finished growing. Run after each step that draws the tiles again.
 */
async function prototypeAtRest(page: Page) {
	await fitWindowToPage(page);
	await page.evaluate(
		() =>
			new Promise<void>((done) =>
				requestAnimationFrame(() => requestAnimationFrame(() => done())),
			),
	);
	await page.evaluate(async () => {
		await Promise.allSettled(
			document
				.getAnimations()
				.filter((animation) =>
					Number.isFinite(animation.effect?.getComputedTiming().endTime),
				)
				.map((animation) => animation.finished),
		);
	});
}

/**
 * The prototype measures its tiles once when edit mode opens, before the rows have settled to
 * the new padding, so a tile can keep a row too many and stretch. One more render gives the
 * settled layout, which is the one the product draws.
 */
export async function editPrototype(page: Page) {
	await openEditMode(page, "");
	await page.evaluate(() => {
		const board = document.querySelector(".core-bento") as
			| (Element & { __avBento?: { rerender: () => void } })
			| null;
		board?.__avBento?.rerender();
	});
	await prototypeAtRest(page);
}

/** The prototype's tiles are measured once per render; two renders reach the settled layout. */
async function renderPrototypeAgain(page: Page) {
	await page.evaluate(() => {
		const board = document.querySelector(".core-bento") as
			| (Element & { __avBento?: { rerender: () => void } })
			| null;
		board?.__avBento?.rerender();
		board?.__avBento?.rerender();
	});
	await prototypeAtRest(page);
}

/** Applies a preset from the edit bar's Presets menu, then leaves edit mode. */
export async function applyPreset(page: Page, label: string) {
	await page
		.locator(".core-editbar")
		.getByRole("button", { name: /Bố cục mẫu/ })
		.click();
	await page
		.getByRole("menuitemcheckbox", { name: label, exact: true })
		.click();
	await page.locator(".core-home__edit").click();
	await page.locator(".bento.is-editing").waitFor({ state: "detached" });
	// The toast that offers Undo sits over the page until it leaves on its own.
	await page
		.locator(".toast")
		.first()
		.waitFor({ state: "detached", timeout: 15_000 });
}

export async function settleAfterPresetProduct(page: Page, scope: string) {
	await settleProduct(page, scope);
}

export async function settleAfterPresetPrototype(page: Page) {
	await renderPrototypeAgain(page);
}

/** The kit's bento section draws its board when asked: opens it and waits for the tiles. */
export async function openKitBoard(page: Page) {
	await page.locator("#kit-bento .kit-bento-toggle button").click();
	await page
		.locator("#kit-bento .bento-tile .tile-content > *")
		.first()
		.waitFor();
}
