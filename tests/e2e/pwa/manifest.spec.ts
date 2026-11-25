import { expect, test } from "@playwright/test";

test("the manifest is served with the fields an installable app needs", async ({
	page,
	request,
}) => {
	await page.goto("/");
	const href = await page.locator('link[rel="manifest"]').getAttribute("href");
	expect(href).toBe("/manifest.webmanifest");

	const response = await request.get(href as string);
	expect(response.ok()).toBe(true);
	const manifest = await response.json();
	expect(manifest).toMatchObject({
		name: "AriadnevFeed",
		start_url: "/",
		scope: "/",
		display: "standalone",
	});
	expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
});

test("every icon in the manifest and the home screen icon resolve to a PNG", async ({
	page,
	request,
}) => {
	await page.goto("/");
	const manifest = await (await request.get("/manifest.webmanifest")).json();
	const touch = await page
		.locator('link[rel="apple-touch-icon"]')
		.getAttribute("href");
	for (const src of [
		...manifest.icons.map((icon: { src: string }) => icon.src),
		touch,
	]) {
		const response = await request.get(src as string);
		expect(response.ok(), src).toBe(true);
		expect(response.headers()["content-type"], src).toContain("image/png");
	}
});

test("the head carries a browser bar colour for each theme", async ({
	page,
}) => {
	await page.goto("/");
	const colours = await page
		.locator('meta[name="theme-color"]')
		.evaluateAll((metas) =>
			metas.map((meta) => ({
				media: meta.getAttribute("media"),
				content: meta.getAttribute("content"),
			})),
		);
	expect(colours.map((colour) => colour.media)).toEqual([
		"(prefers-color-scheme: dark)",
		"(prefers-color-scheme: light)",
	]);
	for (const { content } of colours) expect(content).toMatch(/^#[0-9a-f]{6}$/i);
});

test("the service worker is served from the site root as JavaScript", async ({
	request,
}) => {
	const response = await request.get("/sw.js");
	expect(response.ok()).toBe(true);
	expect(response.headers()["content-type"]).toMatch(/javascript/);
});
