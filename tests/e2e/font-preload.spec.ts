import { expect, type Page, test } from "@playwright/test";

type FontRequest = { name: string; initiator: string };

// Fetches the page and returns every font file it requested with what started the request: a
// `link` initiator is a <link rel="preload">, a `css` initiator is a @font-face rule that
// found a character in its unicode-range on the page.
async function fontRequests(page: Page): Promise<FontRequest[]> {
	await page.goto("/", { waitUntil: "networkidle" });
	await page.evaluate(() => document.fonts.ready);
	return page.evaluate(() =>
		performance
			.getEntriesByType("resource")
			.filter((entry) => entry.name.endsWith(".woff2"))
			.map((entry) => ({
				name: entry.name,
				initiator: (entry as PerformanceResourceTiming).initiatorType,
			})),
	);
}

const preloaded = (page: Page) =>
	page
		.locator('head link[rel="preload"][as="font"]')
		.evaluateAll((links) =>
			links.map((link) => (link as HTMLLinkElement).getAttribute("href") ?? ""),
		);

test("a Vietnamese page preloads the Vietnamese font subset and fetches it", async ({
	page,
}) => {
	const requests = await fontRequests(page);
	await expect(page.locator("html")).toHaveAttribute("lang", "vi");
	expect((await preloaded(page)).some((href) => /vietnamese/.test(href))).toBe(
		true,
	);
	const vietnamese = requests.filter((request) =>
		/plus-jakarta-sans-vietnamese/.test(request.name),
	);
	expect(vietnamese.map((request) => request.initiator)).toEqual(["link"]);
});

// The English status page still shows the name of the other language, "Tiếng Việt", so the
// stylesheet may fetch the Vietnamese subset for those few characters. What an English page
// must not do is request it ahead of the stylesheet, which is what a preload does.
test("an English page does not preload the Vietnamese font subset", async ({
	browser,
}) => {
	const context = await browser.newContext({ locale: "en-US" });
	const page = await context.newPage();
	const requests = await fontRequests(page);
	await expect(page.locator("html")).toHaveAttribute("lang", "en");

	const hrefs = await preloaded(page);
	expect(hrefs.some((href) => /latin/.test(href))).toBe(true);
	expect(hrefs.some((href) => /vietnamese/.test(href))).toBe(false);

	const latin = requests.filter((request) =>
		/plus-jakarta-sans-latin-wght/.test(request.name),
	);
	expect(latin.map((request) => request.initiator)).toEqual(["link"]);
	const vietnamese = requests.filter((request) =>
		/plus-jakarta-sans-vietnamese/.test(request.name),
	);
	expect(vietnamese.filter((request) => request.initiator === "link")).toEqual(
		[],
	);
	await context.close();
});
