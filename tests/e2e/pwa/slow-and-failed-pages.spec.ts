import { expect, type Page, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { openWithWorker, storedRequests } from "./support";

// The service worker is allowed here (the default for this project). A page that is merely slow
// is the server's to answer; only a network that fails shows the offline page.

/** Longer than the three seconds the worker waits for a digest page. */
const SLOW_MS = 4500;

/** Holds every worker request that matches the pattern for SLOW_MS, then lets it through. */
async function slow(page: Page, pattern: string): Promise<void> {
	await page.context().route(pattern, async (route) => {
		await new Promise((done) => setTimeout(done, SLOW_MS));
		await route.continue().catch(() => undefined);
	});
}

test("a slow sign-in callback is answered by the server, never by the offline page", async ({
	page,
}) => {
	await openWithWorker(page);
	await slow(page, "**/auth/callback**");
	const started = Date.now();
	await page.goto("/auth/callback?code=slow&state=slow");
	// The server answers a callback it does not know with a redirect to the sign-in page.
	await expect(page).toHaveURL(/\/sign-in\?error=/);
	expect(page.url()).not.toContain("/offline");
	// The callback really was held back, so the answer is the server's own and not a shortcut.
	expect(Date.now() - started).toBeGreaterThanOrEqual(SLOW_MS - 500);
});

test("a slow live page is answered by the server, never by the offline page", async ({
	page,
}) => {
	await openWithWorker(page);
	await slow(page, "**/rankings");
	await page.goto("/rankings");
	await expect(page).toHaveURL(/\/rankings$/);
	await waitForHydration(page);
	expect(page.url()).not.toContain("/offline");
});

test("a slow digest page still falls back to the copy saved earlier", async ({
	page,
}) => {
	// No digest route marks its pages public yet, so the first visit plays the server.
	await page.context().route("**/digest/2026-11-23", async (route) => {
		const response = await route.fetch();
		await route.fulfill({
			response,
			headers: { ...response.headers(), "X-AV-Cacheable": "public" },
		});
	});
	await openWithWorker(page);
	await page.goto("/digest/2026-11-23");
	await waitForHydration(page);
	const heading =
		(await page.getByRole("heading", { level: 1 }).first().textContent()) ?? "";
	expect(heading).not.toBe("");
	await expect
		.poll(() =>
			storedRequests(page).then((all) =>
				all.filter((entry) => entry.cache === "digest-pages"),
			),
		)
		.toEqual([{ cache: "digest-pages", url: "/digest/2026-11-23" }]);

	// From now on the server does not answer until the test lets it. The saved copy has to come
	// first, once the worker's three seconds are over.
	let release: () => void = () => undefined;
	const gate = new Promise<void>((done) => {
		release = done;
	});
	await page.context().unroute("**/digest/2026-11-23");
	await page.context().route("**/digest/2026-11-23", async (route) => {
		await gate;
		await route.continue().catch(() => undefined);
	});
	try {
		await page.goto("/digest/2026-11-23");
		await expect(page).toHaveURL(/\/digest\/2026-11-23$/);
		expect(page.url()).not.toContain("/offline");
		// The saved copy's own content is on screen while the server is still held back.
		await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(
			heading,
		);
	} finally {
		release();
	}
});

test("a network that fails still shows the offline page", async ({ page }) => {
	await openWithWorker(page);
	await page.context().route("**/rankings", (route) => route.abort("failed"));
	await page.goto("/rankings");
	await expect(page).toHaveURL(/\/offline\?to=%2Frankings$/);
	await expect(
		page.getByRole("heading", { level: 1, name: "Bạn đang ngoại tuyến" }),
	).toBeVisible();
});
