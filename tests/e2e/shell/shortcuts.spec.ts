import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

test("g then f goes to the feed", async ({ page }) => {
	await page.goto("/kit");
	await waitForHydration(page);
	await page.locator("body").press("g");
	await page.locator("body").press("f");
	await expect(page).toHaveURL(/\/feed$/);
});

test("turning single-key shortcuts off disables g sequences, and Ctrl+K stays on", async ({
	page,
}) => {
	await page.addInitScript(() =>
		window.localStorage.setItem("av-shortcuts-single", "false"),
	);
	await page.goto("/kit");
	await waitForHydration(page);
	await expect(page.locator(".search-trigger")).toHaveAttribute(
		"aria-keyshortcuts",
		"Control+K Meta+K",
	);
	await page.locator("body").press("g");
	await page.locator("body").press("f");
	await page.waitForTimeout(200);
	await expect(page).toHaveURL(/\/kit$/);
});

test("typing g in an input does nothing", async ({ page }) => {
	await page.goto("/kit");
	await waitForHydration(page);
	const input = page.locator("input[type='text'], input:not([type])").first();
	await input.fill("");
	await input.focus();
	await page.keyboard.type("gf");
	await page.waitForTimeout(200);
	await expect(page).toHaveURL(/\/kit$/);
	await expect(input).toHaveValue("gf");
});

test("the search trigger lists the shortcuts that open the palette", async ({
	page,
}) => {
	await page.goto("/kit");
	await expect(page.locator(".search-trigger")).toHaveAttribute(
		"aria-keyshortcuts",
		"Control+K Meta+K /",
	);
});
