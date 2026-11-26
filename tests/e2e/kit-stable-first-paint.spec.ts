import { expect, test } from "@playwright/test";

// The kit page is long and every section above its visual blocks must already have its final
// height in the server HTML. If any of them fills in after hydration the page grows and
// everything below moves by a fraction of a pixel, so the height measured right after the
// document loads must be the height it keeps once scripts have run and fonts are ready.
const viewports = [
	{ name: "desktop", width: 1280, height: 900 },
	{ name: "phone", width: 390, height: 844 },
] as const;
const themes = ["dark", "light"] as const;
const locales = ["vi-VN", "en-US"] as const;

for (const viewport of viewports) {
	for (const theme of themes) {
		for (const locale of locales) {
			test(`the kit page keeps its height through hydration and fonts in ${theme}, ${viewport.name}, ${locale}`, async ({
				browser,
			}) => {
				const context = await browser.newContext({
					viewport: { width: viewport.width, height: viewport.height },
					colorScheme: theme,
					locale,
				});
				const page = await context.newPage();
				await page.goto("/kit", { waitUntil: "domcontentloaded" });
				const height = () =>
					page.evaluate(() => document.documentElement.scrollHeight);
				const first = await height();

				await page.waitForLoadState("load");
				// The font set says when every face in use has loaded.
				await page.evaluate(() => document.fonts.ready);
				await page.waitForLoadState("networkidle");
				expect(await height()).toBe(first);
				await context.close();
			});
		}
	}
}

test("the colour and radius tables are in the server HTML with their values", async ({
	request,
}) => {
	const html = await (await request.get("/kit")).text();
	const tokens = html.match(/<code>--[a-z0-9-]+<\/code>/g) ?? [];
	expect(tokens.length).toBeGreaterThan(40);
	expect(html).toContain("#3BE8FF");
	expect(html).toContain("999px");
});
