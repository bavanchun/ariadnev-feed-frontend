import type { Page } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

/**
 * Waits until a sample screen of the kit is in its final state.
 *
 * A kit screen is a lazy boundary: the server sends its markup, but its stylesheet and its code
 * arrive after the page's own hydration flag, and for that stretch the markup is drawn without the
 * screen's styles (links 18 px tall, a layout of another width) and cannot answer a click. The
 * screen is ready when all of these hold on two consecutive animation frames:
 *
 * - React has attached to the screen's own elements (its code and its stylesheet are both in);
 * - every stylesheet of the document has loaded and every font has finished loading;
 * - the screen region and the page have not changed size since the previous frame.
 */
export async function waitForScreenSettled(
	page: Page,
	region = "[data-screen-region]",
): Promise<void> {
	await waitForHydration(page);
	await page.evaluate(
		(regionSelector) =>
			new Promise<void>((resolve) => {
				const attached = (node: Element) =>
					Object.keys(node).some((key) => key.startsWith("__reactFiber$"));
				const ready = (box: Element) => {
					const content = Array.from(
						box.querySelectorAll("a, button, li, p, h1, h2, h3, td, th, div"),
					).filter((node) => node.closest("svg") === null);
					const last = content.at(-1);
					return (
						last !== undefined &&
						attached(last) &&
						document.fonts.status === "loaded" &&
						Array.from(
							document.querySelectorAll<HTMLLinkElement>(
								'link[rel="stylesheet"]',
							),
						).every((link) => link.sheet !== null)
					);
				};
				const measure = (box: Element) => {
					const { width, height } = box.getBoundingClientRect();
					return `${width}x${height}/${document.documentElement.scrollHeight}`;
				};
				let previous = "";
				let steady = 0;
				const frame = () => {
					const box = document.querySelector(regionSelector);
					const now = box === null ? "" : measure(box);
					steady =
						box !== null && ready(box) && now === previous ? steady + 1 : 0;
					previous = now;
					if (steady >= 2) resolve();
					else requestAnimationFrame(frame);
				};
				requestAnimationFrame(frame);
			}),
		region,
	);
}
