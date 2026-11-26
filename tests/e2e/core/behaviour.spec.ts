import { expect, test } from "@playwright/test";
import { waitForScreenSettled } from "./screen-settled";

// What the populated screens do, through the kit's sample screens (their data arrives with the
// API; the behaviour lives in the components and is the same).

test("feed: J and K move between stories and Enter opens the focused one", async ({
	page,
}) => {
	await page.goto("/kit/screens/feed");
	await waitForScreenSettled(page);
	// The keys exist once the screen has registered them, which it marks on the list.
	await expect(page.locator(".core-feed-host")).toHaveAttribute(
		"aria-keyshortcuts",
		"j",
	);
	const rows = page.locator("article[data-key]");
	await rows.first().focus();
	await page.keyboard.press("j");
	await expect(rows.nth(1)).toBeFocused();
	await page.keyboard.press("j");
	await expect(rows.nth(2)).toBeFocused();
	await page.keyboard.press("k");
	await expect(rows.nth(1)).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/kit\/screens\/feed-item$/);
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("feed: O opens the original of the focused story in a new tab", async ({
	page,
}) => {
	await page.context().route("**/research.example.org/**", (route) =>
		route.fulfill({
			contentType: "text/html",
			body: "<title>original</title>",
		}),
	);
	await page.goto("/kit/screens/feed");
	await waitForScreenSettled(page);
	await expect(page.locator(".core-feed-host")).toHaveAttribute(
		"aria-keyshortcuts",
		"j",
	);
	await page.locator("article[data-key]").first().focus();
	const popup = page.waitForEvent("popup");
	await page.keyboard.press("o");
	await expect(await popup).toHaveURL(/research\.example\.org/);
});

test("compare: a repository leaves with its chip's remove button and returns from the Add menu", async ({
	page,
}) => {
	await page.goto("/kit/screens/compare");
	await waitForScreenSettled(page);
	const chips = page.locator(".core-cmp-chips li");
	await expect(chips).toHaveCount(3);
	await chips.first().locator(".av-chip__remove").click();
	await expect(chips).toHaveCount(2);
	await page.locator(".core-cmp-add button").first().click();
	await page.getByRole("menuitem").first().click();
	await expect(chips).toHaveCount(3);
});

test("repository: the star history reads each day by arrow keys and by pointer", async ({
	page,
}) => {
	await page.goto("/kit/screens/repo");
	await waitForScreenSettled(page);
	const history = page.locator(".core-repo__wide .chart__plot");
	await history.scrollIntoViewIfNeeded();
	await history.focus();
	await expect(history.locator(".chart__tip.is-on")).toHaveCount(1);
	const last = Number(await history.getAttribute("aria-valuenow"));
	await history.press("ArrowLeft");
	expect(Number(await history.getAttribute("aria-valuenow"))).toBe(last - 1);

	const flow = page.locator(".core-flow .core-micro__plot");
	await flow.focus();
	await expect(flow).toHaveAttribute("aria-valuenow", "29");
	await page.keyboard.press("ArrowLeft");
	await expect(flow).toHaveAttribute("aria-valuenow", "28");
	await page.keyboard.press("Home");
	await expect(flow).toHaveAttribute("aria-valuenow", "0");
	await expect(page.locator(".core-flow .core-micro__readout")).toContainText(
		"25",
	);
	const box = await flow.boundingBox();
	if (!box) throw new Error("the daily chart has no box");
	await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2);
	await expect(flow).not.toHaveAttribute("aria-valuenow", "0");
	expect(Number(await flow.getAttribute("aria-valuenow"))).toBeGreaterThan(20);
});

test("rankings: the period switch and a column header change what is ranked", async ({
	page,
}) => {
	await page.goto("/kit/screens/rankings");
	await waitForScreenSettled(page);
	const firstRow = page.locator(".core-rank-table tbody tr").first();
	const before = await firstRow.textContent();
	const periods = page.locator(".core-rank__toolbar [data-value]");
	await periods.nth(1).click();
	await expect(periods.nth(1)).toHaveAttribute("aria-pressed", "true");
	await expect(firstRow).not.toHaveText(before ?? "");

	await page.locator(".core-rank-table th .th-sort").nth(1).click();
	await expect(
		page.locator(
			'.core-rank-table th[aria-sort="ascending"], .core-rank-table th[aria-sort="descending"]',
		),
	).toHaveCount(1);
});
