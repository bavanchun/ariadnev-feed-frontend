import { expect, type Page, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { openWithWorker, storedRequests } from "./support";

// No digest route marks its pages public yet, so these tests play the server: the response to a
// digest page request is passed on with the headers the digest routes will set.
async function serveDigestWith(
	page: Page,
	headers: Record<string, string>,
): Promise<void> {
	await page.context().route("**/digest/2026-11-23", async (route) => {
		const response = await route.fetch();
		await route.fulfill({
			response,
			headers: { ...response.headers(), ...headers },
		});
	});
}

const digestEntries = (page: Page) =>
	storedRequests(page).then((all) =>
		all.filter((entry) => entry.cache === "digest-pages"),
	);

test("a digest page the server marks public is stored, listed on the offline page and readable offline", async ({
	page,
	context,
}) => {
	await serveDigestWith(page, { "X-AV-Cacheable": "public" });
	await openWithWorker(page);
	await page.goto("/digest/2026-11-23");
	await waitForHydration(page);
	await expect
		.poll(() => digestEntries(page))
		.toEqual([{ cache: "digest-pages", url: "/digest/2026-11-23" }]);

	await context.setOffline(true);
	await page.goto("/digest/2026-11-23");
	await expect(page).toHaveURL(/\/digest\/2026-11-23$/);

	await page.goto("/offline");
	await waitForHydration(page);
	await expect(
		page.getByRole("navigation", { name: "Đã lưu để đọc ngoại tuyến" }),
	).toBeVisible();
	await expect(
		page.getByRole("link", { name: /\/digest\/2026-11-23/ }),
	).toBeVisible();
});

test("a digest page without the public marker is not stored", async ({
	page,
}) => {
	await serveDigestWith(page, {});
	await openWithWorker(page);
	await page.goto("/digest/2026-11-23");
	await waitForHydration(page);
	expect(await digestEntries(page)).toEqual([]);
	// A request the worker made in the background can still be inside the route handler when the
	// test ends; leaving the handler in place would report that as a failure of this test.
	await page.context().unrouteAll({ behavior: "ignoreErrors" });
});

test("a private, no-store response is not stored even when it carries the public marker", async ({
	page,
}) => {
	await serveDigestWith(page, {
		"X-AV-Cacheable": "public",
		"Cache-Control": "private, no-store",
	});
	await openWithWorker(page);
	await page.goto("/digest/2026-11-23");
	await waitForHydration(page);
	expect(await digestEntries(page)).toEqual([]);
});
