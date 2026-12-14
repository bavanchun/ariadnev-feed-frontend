import { expect, test } from "@playwright/test";

// The member's /home sits behind the sign-in guard, so this runs only in the `signed-in-visual`
// project. Each test opens its own context for its viewport and theme, and gives it the
// project's stored member session, so it signs in the same way as every other signed-in check.
// The board must already have its final height in the server HTML: a board that is drawn at
// the wrong width, or fills in, after hydration moves everything below it. The height measured
// right after the document loads must be the height it keeps once scripts have run, fonts are
// ready and the network is idle.
const viewports = [
	{ name: "desktop", width: 1280, height: 900 },
	{ name: "tablet", width: 820, height: 1000 },
	{ name: "phone", width: 390, height: 844 },
] as const;
const themes = ["dark", "light"] as const;

for (const viewport of viewports) {
	for (const theme of themes) {
		test(`the home page keeps its height through hydration and fonts in ${theme}, ${viewport.name}`, async ({
			browser,
			storageState,
		}) => {
			const context = await browser.newContext({
				viewport: { width: viewport.width, height: viewport.height },
				colorScheme: theme,
				locale: "vi-VN",
				storageState,
			});
			const page = await context.newPage();
			await page.goto("/home", { waitUntil: "domcontentloaded" });
			const height = () =>
				page.evaluate(() => document.documentElement.scrollHeight);
			const first = await height();

			await page.waitForLoadState("load");
			await page.evaluate(() => document.fonts.ready);
			await page.waitForLoadState("networkidle");
			// The board is on the page, so a height that never changed is not an empty page.
			await expect(page.locator(".bento-tile").first()).toBeVisible();
			expect(await height()).toBe(first);
			await context.close();
		});
	}
}
