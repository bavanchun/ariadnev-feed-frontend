import { expect, test } from "@playwright/test";
import { expectNoRunningMotion, trackViewTransitions } from "../support/motion";
import { waitForScreenSettled } from "./screen-settled";

// Run by the reduced-motion project, which sets the system preference.

test("@motion opening a story from the feed starts no view transition and no long animation", async ({
	page,
}) => {
	await trackViewTransitions(page);
	await page.goto("/kit/screens/feed");
	await waitForScreenSettled(page);
	// Enter is handled by a listener the list attaches when it mounts, marked by its keys.
	await expect(page.locator(".core-feed-host")).toHaveAttribute(
		"aria-keyshortcuts",
		"j",
	);
	await page.locator("article[data-key]").first().focus();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/kit\/screens\/feed-item$/);
	await expectNoRunningMotion(page);
});

test("@motion sorting the rankings animates nothing", async ({ page }) => {
	await trackViewTransitions(page);
	await page.goto("/kit/screens/rankings");
	await waitForScreenSettled(page);
	await page.locator(".core-rank-table th .th-sort").nth(1).click();
	await expectNoRunningMotion(page);
});

test("@motion the repository's charts draw at once", async ({ page }) => {
	await trackViewTransitions(page);
	await page.goto("/kit/screens/repo");
	await waitForScreenSettled(page);
	await page.locator(".core-repo__wide .chart__plot").scrollIntoViewIfNeeded();
	await expectNoRunningMotion(page);
});
