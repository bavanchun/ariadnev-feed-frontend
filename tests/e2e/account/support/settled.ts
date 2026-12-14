import type { Page } from "@playwright/test";

/**
 * Waits until a screen has finished arriving, so a capture or a scan sees the final design: the
 * screen's own leaf is on the page and, in the product, attached to React (a kit screen loads its code and styles after hydration, the
 * prototype loads its data after its first paint), every stylesheet and font has loaded, and the
 * page and the screen region keep the same size across two consecutive frames.
 */
export async function waitForScreenSettled(
	page: Page,
	leaf: string,
	region = "[data-screen-region], #av-main .screen-host",
): Promise<void> {
	await page.locator(leaf).first().waitFor({ state: "visible" });
	// In the product the screen's controls must also answer clicks: a kit screen's code arrives
	// after the page's own hydration flag. The prototype is plain DOM and has no such step, so a page that has not set the flag yet
	// passes: wait for the page's hydration first when a click follows.
	await page.waitForFunction((regionSelector) => {
		if (!document.documentElement.hasAttribute("data-hydrated")) return true;
		// The page's own flag comes first; the screen's controls answer to React a little later.
		const controls = Array.from(
			document
				.querySelector(regionSelector)
				?.querySelectorAll("button, input, select, textarea") ?? [],
		).filter((node) => node.closest("svg") === null);
		return (
			controls.length > 0 &&
			controls.every((node) =>
				Object.keys(node).some((key) => key.startsWith("__reactFiber$")),
			)
		);
	}, region);
	await page.evaluate(() => document.fonts.ready);
	await page.waitForFunction(() =>
		[...document.querySelectorAll('link[rel="stylesheet"]')].every(
			(link) => (link as HTMLLinkElement).sheet !== null,
		),
	);
	await page.evaluate(
		(regionSelector) =>
			new Promise<void>((resolve) => {
				const sizeOf = () => {
					const box = document
						.querySelector(regionSelector)
						?.getBoundingClientRect();
					return `${document.documentElement.scrollHeight}:${box?.width}x${box?.height}`;
				};
				let last = sizeOf();
				let stable = 0;
				const tick = () => {
					const now = sizeOf();
					stable = now === last ? stable + 1 : 0;
					last = now;
					if (stable >= 2) resolve();
					else requestAnimationFrame(tick);
				};
				requestAnimationFrame(tick);
			}),
		region,
	);
}

/**
 * Plays the entrance of every chart on the page, so a capture sees them drawn: a chart below the
 * fold waits to be seen, so the viewport grows to the whole page, and the animations that start
 * are allowed to finish.
 *
 * Both sides of a comparison need it. A full-page screenshot of a page taller than its viewport
 * resizes the window for a moment, and a prototype chart that sees that width redraws itself in
 * it, so the capture can hold axis labels many times their size.
 */
export async function revealCharts(page: Page): Promise<void> {
	const size = page.viewportSize();
	if (!size) return;
	const height = await page.evaluate(
		() => document.documentElement.scrollHeight,
	);
	if (height > size.height) await page.setViewportSize({ ...size, height });
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() =>
					requestAnimationFrame(() =>
						Promise.all(document.getAnimations().map((a) => a.finished)).then(
							() => resolve(),
						),
					),
				),
			),
	);
}
