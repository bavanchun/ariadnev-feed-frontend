import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

// Runs only in the `journey` project: the feed with real items from the local backend, as a
// visitor. The backend must have ingested some items (see the README).

test("the feed lists real items, loads more, and opens a story with its original address", async ({
	page,
	baseURL,
}) => {
	const appOrigin = new URL(baseURL ?? "").origin;
	const foreign: string[] = [];
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.protocol.startsWith("http") && url.origin !== appOrigin)
			foreign.push(request.url());
	});

	await page.goto("/feed");
	await waitForHydration(page);
	const links = page.locator('.core-feed-list a[href^="/feed/"]');
	await expect(links.first()).toBeVisible();
	const first = await links.count();
	expect(first).toBeGreaterThan(0);

	const more = page
		.locator(".core-feed-host .cursor-pager")
		.getByRole("button");
	await expect(more).toHaveCount(1);
	await more.click();
	await expect.poll(() => links.count()).toBeGreaterThan(first);

	await links.first().click();
	await page.waitForURL(/\/feed\/[0-9a-f-]{36}$/);
	const original = page.getByRole("link", { name: /Mở bài gốc/ });
	await expect(original).toHaveAttribute("href", /^https?:\/\//);
	await expect(original).toHaveAttribute("rel", /noopener/);

	// Every request the browser made went to the app's own origin.
	expect(foreign).toEqual([]);
});

test("an unknown story answers 404 and shows the not-found screen", async ({
	page,
}) => {
	const response = await page.goto(
		"/feed/0192f6a0-0000-7000-8000-000000000000",
	);
	expect(response?.status()).toBe(404);
	await expect(page.locator(".sx-h1")).toHaveText(
		"Trang này rơi khỏi bảng xếp hạng.",
	);
});
