import { expect, type Page, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { waitForScreenSettled } from "./support/settled";

const screen = "/kit/screens/account-preferences";

const panel = (page: Page) => page.locator("#acc-sec-display");

async function open(page: Page) {
	await page.goto(screen);
	await waitForHydration(page);
	await waitForScreenSettled(page, "#acc-sec-display");
	await expect(
		page.getByRole("heading", { level: 2, name: "Hiển thị và bàn phím" }),
	).toBeVisible();
}

test("the theme applies at once and stays after a reload", async ({ page }) => {
	await open(page);
	await panel(page).getByRole("button", { name: "Sáng", exact: true }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	await page.reload();
	await waitForHydration(page);
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	await expect(
		panel(page).getByRole("button", { name: "Sáng", exact: true }),
	).toHaveAttribute("aria-pressed", "true");
});

test("reduced motion applies at once, is announced and stays after a reload", async ({
	page,
}) => {
	await open(page);
	const motion = page.getByRole("switch", { name: "Giảm chuyển động" });
	await expect(motion).not.toBeChecked();
	await motion.click();
	await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
	await expect(page.getByText("Đã bật giảm chuyển động")).toBeVisible();
	await page.reload();
	await waitForHydration(page);
	await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
	await expect(
		page.getByRole("switch", { name: "Giảm chuyển động" }),
	).toBeChecked();
});

test("the language changes at once and stays after a reload", async ({
	page,
}) => {
	await open(page);
	await panel(page)
		.getByRole("button", { name: "English", exact: true })
		.click();
	await expect(
		page.getByRole("heading", { level: 2, name: "Display and keyboard" }),
	).toBeVisible();
	await page.reload();
	await waitForHydration(page);
	await expect(
		page.getByRole("heading", { level: 2, name: "Display and keyboard" }),
	).toBeVisible();
});

test("single-key shortcuts switch off and stay off after a reload", async ({
	page,
}) => {
	await open(page);
	const keys = page.getByRole("switch", { name: "Phím tắt một phím" });
	await expect(keys).toBeChecked();
	await keys.click();
	await expect(keys).not.toBeChecked();
	expect(
		await page.evaluate(() => localStorage.getItem("av-shortcuts-single")),
	).toBe("false");
	await page.reload();
	await waitForHydration(page);
	await expect(
		page.getByRole("switch", { name: "Phím tắt một phím" }),
	).not.toBeChecked();
});

test("resetting the dashboard layout asks first, clears the stored layout and can be undone", async ({
	page,
}) => {
	await open(page);
	await page.evaluate(() =>
		localStorage.setItem("av-home-layout:v1", '{"order":["a"]}'),
	);
	await page.getByRole("button", { name: "Đặt lại bố cục" }).click();
	const dialog = page.getByRole("dialog");
	// Cancelling leaves the layout alone.
	await dialog.getByRole("button", { name: "Huỷ" }).click();
	await expect(dialog).toBeHidden();
	expect(
		await page.evaluate(() => localStorage.getItem("av-home-layout:v1")),
	).toBe('{"order":["a"]}');

	await page.getByRole("button", { name: "Đặt lại bố cục" }).click();
	await page
		.getByRole("dialog")
		.getByRole("button", { name: "Đặt lại bố cục" })
		.click();
	await expect(page.getByText("Đã đặt lại bố cục trang chủ")).toBeVisible();
	expect(
		await page.evaluate(() => localStorage.getItem("av-home-layout:v1")),
	).toBeNull();

	await page.getByRole("button", { name: "Hoàn tác" }).click();
	await expect(page.getByText("Đã khôi phục bố cục trang chủ")).toBeVisible();
	expect(
		await page.evaluate(() => localStorage.getItem("av-home-layout:v1")),
	).toBe('{"order":["a"]}');
});
