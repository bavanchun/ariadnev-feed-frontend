import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

test.use({ viewport: { width: 1440, height: 900 } });

test("the sidebar collapses to the rail, the choice survives a reload, and the server already draws it", async ({
	page,
	context,
	baseURL,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	const sidebar = page.locator(".sidebar");
	expect((await sidebar.boundingBox())?.width).toBeGreaterThan(200);

	await page.getByRole("button", { name: "Thu gọn thanh bên" }).click();
	await expect(page.locator(".shell.is-rail")).toHaveCount(1);
	await expect
		.poll(async () => (await sidebar.boundingBox())?.width)
		.toBeLessThan(100);
	const cookies = await context.cookies();
	expect(cookies.find((cookie) => cookie.name === "av-rail")?.value).toBe("1");

	// The server HTML of the next request carries the rail, so nothing shifts after hydration.
	const html = await (
		await page.request.get(`${baseURL}/kit`, {
			headers: { cookie: "av-rail=1" },
		})
	).text();
	expect(html).toMatch(/class="shell is-rail"/);
	expect(html).toMatch(/<html[^>]*data-rail="collapsed"/);

	await page.reload();
	await expect(page.locator(".shell.is-rail")).toHaveCount(1);
	await expect(
		page.getByRole("button", { name: "Mở rộng thanh bên" }),
	).toHaveAttribute("aria-pressed", "true");
	// The first column is the rail's width at once, and the main region starts where it ends.
	const main = await page.locator("#av-main").boundingBox();
	expect(main?.x).toBeCloseTo(68, 0);

	await page.getByRole("button", { name: "Mở rộng thanh bên" }).click();
	await expect(page.locator(".shell.is-rail")).toHaveCount(0);
	await expect
		.poll(async () => (await page.locator("#av-main").boundingBox())?.x)
		.toBeCloseTo(248, 0);
});

test("a collapsed rail names each item in a tooltip", async ({
	page,
	context,
	baseURL,
}) => {
	await context.addCookies([
		{ name: "av-rail", value: "1", url: baseURL as string },
	]);
	await page.goto("/kit");
	await waitForHydration(page);
	await page
		.locator(".sidebar")
		.getByRole("link", { name: "Xếp hạng" })
		.hover();
	await expect(page.getByRole("tooltip", { name: "Xếp hạng" })).toBeVisible();
});
