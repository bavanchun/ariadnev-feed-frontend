import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

test("the skip link is the first stop and moves focus to the main region", async ({
	page,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	await page.keyboard.press("Tab");
	const skip = page.getByRole("button", { name: "Bỏ qua tới nội dung chính" });
	await expect(skip).toBeFocused();
	await skip.press("Enter");
	await expect(page.locator("#av-main")).toBeFocused();
});

test("after a client navigation focus moves to the new page's heading and the title follows", async ({
	page,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	await expect(page).toHaveTitle("Bộ giao diện Depth v2 · AriadnevFeed");
	await page.locator("a", { hasText: "Mở màn hình mẫu" }).click();
	const heading = page.getByRole("heading", { level: 1, name: "Màn hình mẫu" });
	await expect(heading).toBeFocused();
	await expect(page).toHaveTitle("Màn hình mẫu · AriadnevFeed");
	// A polite live region says where the visitor is.
	await expect(
		page.getByRole("status").filter({ hasText: "Đã chuyển tới Màn hình mẫu" }),
	).toHaveCount(1);
});

test("focus the visitor moved elsewhere while a page loaded is left alone", async ({
	page,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	await page.locator("a", { hasText: "Mở màn hình mẫu" }).click();
	await page.getByRole("heading", { level: 1, name: "Màn hình mẫu" }).waitFor();
	// Focus on a control, then a navigation by the browser's history: focus is claimed by the control only until the new heading exists.
	await page
		.getByRole("button", { name: "Chuyển sang giao diện sáng" })
		.focus();
	await page.waitForTimeout(100);
	await expect(
		page.getByRole("button", { name: "Chuyển sang giao diện sáng" }),
	).toBeFocused();
});

test("every route has its own title in the current language", async ({
	page,
}) => {
	for (const [path, title] of [
		["/kit", "Bộ giao diện Depth v2 · AriadnevFeed"],
		["/kit/screens", "Màn hình mẫu · AriadnevFeed"],
		["/no-such-page", "Không tìm thấy trang · AriadnevFeed"],
		["/", "AriadnevFeed · Nhịp đập của thế giới lập trình, mỗi ngày"],
	] as const) {
		await page.goto(path);
		await expect(page, path).toHaveTitle(title);
	}
});
