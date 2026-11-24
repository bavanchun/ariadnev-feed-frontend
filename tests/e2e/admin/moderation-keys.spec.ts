import { expect, test } from "@playwright/test";
import { waitForScreenSettled } from "../core/screen-settled";

// The moderation keys, through the kit entry (the queue is the same on the route once moderation
// has a source). The queue lists waiting items oldest first, and the first one starts selected.

const desktop = { width: 1280, height: 900 };

async function open(page: import("@playwright/test").Page) {
	await page.setViewportSize(desktop);
	await page.goto("/kit/screens/admin-moderation");
	await waitForScreenSettled(page);
}

const items = (page: import("@playwright/test").Page) =>
	page.locator(".adm-q__item");
const selected = (page: import("@playwright/test").Page) =>
	page.locator(".adm-q__item.is-selected");

test("the keys are listed and mark the buttons they press", async ({
	page,
}) => {
	await open(page);
	await expect(
		page.getByRole("button", { name: "Duyệt" }).first(),
	).toHaveAttribute("aria-keyshortcuts", "a");
});

test("J and K move the selection through the queue", async ({ page }) => {
	await open(page);
	const first = await selected(page).getAttribute("data-id");
	await page.locator(".adm-q__main").first().focus();
	await page.keyboard.press("j");
	await expect(selected(page)).not.toHaveAttribute("data-id", first ?? "");
	await page.keyboard.press("k");
	await expect(selected(page)).toHaveAttribute("data-id", first ?? "");
});

test("A approves the selected news item and the queue moves on", async ({
	page,
}) => {
	await open(page);
	// The oldest waiting item is a source proposal, which is approved from Sources; move to a news item.
	await page.locator(".adm-q__main").first().focus();
	await page.keyboard.press("j");
	const id = await selected(page).getAttribute("data-id");
	const before = await items(page).count();
	await page.keyboard.press("a");
	await expect(items(page)).toHaveCount(before - 1);
	await expect(page.locator(`.adm-q__item[data-id="${id}"]`)).toHaveCount(0);
	await expect(selected(page)).toHaveCount(1);
});

test("H hides, P pins and U undoes the last decision", async ({ page }) => {
	await open(page);
	await page.locator(".adm-q__main").first().focus();
	await page.keyboard.press("j");
	const total = await items(page).count();
	await page.keyboard.press("h");
	await expect(items(page)).toHaveCount(total - 1);
	await page.keyboard.press("p");
	await expect(items(page)).toHaveCount(total - 2);
	await page.keyboard.press("u");
	await expect(items(page)).toHaveCount(total - 1);
	await page.keyboard.press("u");
	await expect(items(page)).toHaveCount(total);
});

test("X selects the item for a bulk action", async ({ page }) => {
	await open(page);
	await page.locator(".adm-q__main").first().focus();
	await page.keyboard.press("x");
	await expect(page.locator(".adm-bulk")).toBeVisible();
	await page.keyboard.press("x");
	await expect(page.locator(".adm-bulk")).toHaveCount(0);
});

test("the keys do nothing while focus is in a field", async ({ page }) => {
	await open(page);
	const total = await items(page).count();
	await page.evaluate(() => {
		const input = document.createElement("input");
		input.setAttribute("aria-label", "Note");
		document.querySelector("[data-screen-region]")?.append(input);
		input.focus();
	});
	await page.keyboard.press("a");
	await page.keyboard.press("h");
	await page.keyboard.press("j");
	await expect(items(page)).toHaveCount(total);
});
