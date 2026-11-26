import { expect, type Page, test } from "@playwright/test";

const themeCookie = "av-theme";
const motionCookie = "av-motion";

test("the server renders the dark theme by default", async ({ request }) => {
	const html = await (await request.get("/")).text();
	expect(html).toMatch(/<html[^>]*data-theme="dark"/);
	expect(html).not.toMatch(/<html[^>]*data-motion/);
	expect(html).toMatch(/<html[^>]*dir="ltr"/);
});

test("the server renders the theme chosen in the cookie", async ({
	request,
}) => {
	const light = await request.get("/", {
		headers: { cookie: `${themeCookie}=light` },
	});
	expect(await light.text()).toMatch(/<html[^>]*data-theme="light"/);

	const unknown = await request.get("/", {
		headers: { cookie: `${themeCookie}=sepia` },
	});
	expect(await unknown.text()).toMatch(/<html[^>]*data-theme="dark"/);
});

test("the server renders the reduced-motion setting from its cookie", async ({
	request,
}) => {
	const reduced = await request.get("/", {
		headers: { cookie: `${motionCookie}=reduce` },
	});
	expect(await reduced.text()).toMatch(/<html[^>]*data-motion="reduce"/);

	const auto = await request.get("/", {
		headers: { cookie: `${motionCookie}=auto` },
	});
	expect(await auto.text()).not.toMatch(/<html[^>]*data-motion/);
});

test("the stored light theme is on the page before any script runs", async ({
	browser,
	baseURL,
}) => {
	const context = await browser.newContext({
		javaScriptEnabled: false,
		locale: "vi-VN",
	});
	await context.addCookies([
		{ name: themeCookie, value: "light", url: baseURL as string },
	]);
	const page = await context.newPage();
	await page.goto("/");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	await expect(page.locator("body")).toHaveCSS(
		"background-color",
		"rgb(244, 245, 247)",
	);
	await context.close();
});

test("the dark theme paints the true black page", async ({ page }) => {
	await page.goto("/");
	await expect(page.locator("body")).toHaveCSS(
		"background-color",
		"rgb(0, 0, 0)",
	);
});

// The production build rewrites 320ms as .32s and 0.01ms as .01ms; the helper reads either
// spelling and returns milliseconds.
async function durationMs(page: Page): Promise<number> {
	return page.evaluate(() => {
		const value = getComputedStyle(document.documentElement)
			.getPropertyValue("--dur-3")
			.trim();
		return value.endsWith("ms")
			? Number.parseFloat(value)
			: Number.parseFloat(value) * 1000;
	});
}

test("the motion durations collapse under the reduced-motion cookie", async ({
	browser,
	baseURL,
}) => {
	const context = await browser.newContext({ locale: "vi-VN" });
	await context.addCookies([
		{ name: motionCookie, value: "reduce", url: baseURL as string },
	]);
	const reduced = await context.newPage();
	await reduced.goto("/");
	expect(await durationMs(reduced)).toBeCloseTo(0.01, 5);
	await context.close();

	const normal = await browser.newPage();
	await normal.goto("/");
	expect(await durationMs(normal)).toBe(320);
	await normal.close();
});

test("the system reduced-motion preference collapses the durations too", async ({
	browser,
}) => {
	const context = await browser.newContext({
		locale: "vi-VN",
		reducedMotion: "reduce",
	});
	const page = await context.newPage();
	await page.goto("/");
	expect(await durationMs(page)).toBeCloseTo(0.01, 5);
	await context.close();
});

test("loading the page contacts no host but the app's own", async ({
	page,
	baseURL,
}) => {
	const origin = new URL(baseURL as string).origin;
	const foreign: string[] = [];
	page.on("request", (request) => {
		const url = request.url();
		if (!url.startsWith("data:") && new URL(url).origin !== origin) {
			foreign.push(url);
		}
	});
	await page.goto("/", { waitUntil: "networkidle" });
	expect(foreign).toEqual([]);
});

test("the fonts are served from the app itself", async ({ page }) => {
	const fonts: string[] = [];
	page.on("response", (response) => {
		if (response.url().endsWith(".woff2")) fonts.push(response.url());
	});
	await page.goto("/", { waitUntil: "networkidle" });
	expect(fonts.length).toBeGreaterThan(0);
	for (const font of fonts) expect(new URL(font).hostname).toBe("localhost");
	// The first Vietnamese text asks for the latin and vietnamese subsets of the body face.
	expect(
		fonts.some((font) => font.includes("plus-jakarta-sans-latin-wght")),
	).toBe(true);
});
