import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { openWithWorker, storedRequests } from "./support";

test("the service worker registers at the site root and takes control of the page", async ({
	page,
}) => {
	await openWithWorker(page);
	const state = await page.evaluate(async () => {
		const registration = await navigator.serviceWorker.ready;
		return {
			scope: registration.scope,
			script: registration.active?.scriptURL,
			controlled: navigator.serviceWorker.controller !== null,
		};
	});
	expect(state.scope).toBe(`${new URL(page.url()).origin}/`);
	expect(state.script).toBe(`${new URL(page.url()).origin}/sw.js`);
	expect(state.controlled).toBe(true);
});

test("the build files and the offline page are stored when the worker installs", async ({
	page,
}) => {
	await openWithWorker(page);
	const stored = await storedRequests(page);
	expect(stored.some((entry) => /\/assets\/.+\.js$/.test(entry.url))).toBe(
		true,
	);
	expect(stored.some((entry) => /\.woff2$/.test(entry.url))).toBe(true);
	expect(
		stored.filter((entry) => entry.cache === "av-offline").map((e) => e.url),
	).toEqual(["/offline"]);
});

test("going to a page that cannot be reached shows the offline page, and Retry returns to it", async ({
	page,
	context,
}) => {
	await openWithWorker(page);
	await context.setOffline(true);
	await page.goto("/rankings");
	await expect(page).toHaveURL(/\/offline\?to=%2Frankings$/);
	await expect(
		page.getByRole("heading", { level: 1, name: "Bạn đang ngoại tuyến" }),
	).toBeVisible();
	await waitForHydration(page);

	await context.setOffline(false);
	await page.getByRole("button", { name: "Thử lại" }).click();
	await expect(page).toHaveURL(/\/rankings$/);
});

test("the offline page shows its own copy and no data", async ({
	page,
	context,
}) => {
	await openWithWorker(page);
	await context.setOffline(true);
	await page.goto("/offline");
	await waitForHydration(page);

	// Everything in the body of the page: the message, its two actions and the figure's status.
	const lines = await page.locator(".sx-body").evaluate((body) => {
		const found: string[] = [];
		const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			const text = node.textContent?.trim();
			if (text) found.push(text);
		}
		return found;
	});
	expect(lines).toEqual([
		"Bạn đang ngoại tuyến",
		"AriadnevFeed không kết nối được mạng. Các trang đã mở vẫn dùng được, phần còn lại sẽ tải lại khi có mạng.",
		"Thử lại",
		"Về trang chủ",
		"Mất kết nối",
	]);
	// Nothing is listed as saved when nothing is saved, and no sample banner is present.
	await expect(page.locator("#pwa-saved-h")).toHaveCount(0);
	await expect(page.locator(".kit-screen-banner")).toHaveCount(0);
});

test("a visited page, a private page and the data calls never enter a cache", async ({
	page,
}) => {
	await openWithWorker(page);
	for (const path of [
		"/rankings",
		"/digest/2026-11-23",
		"/sign-in",
		"/account",
	]) {
		await page.goto(path);
		await waitForHydration(page);
	}
	const stored = await storedRequests(page);
	const kept = stored.filter((entry) => entry.cache !== "av-offline");
	for (const { url } of kept) {
		expect(url, "only build files are stored").toMatch(
			/^\/(assets\/|icons\/|manifest)/,
		);
	}
	for (const { url } of stored) {
		expect(url).not.toMatch(
			/^\/(auth|account|admin|api|_serverFn|digest|rankings|sign-in)/,
		);
	}
	expect(stored.some((entry) => entry.cache === "digest-pages")).toBe(false);
});
