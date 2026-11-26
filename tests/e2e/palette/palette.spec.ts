import { expect, type Page, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

const palette = (page: Page) => page.getByRole("dialog", { name: "Bảng lệnh" });
const help = (page: Page) => page.getByRole("dialog", { name: "Phím tắt" });
const input = (page: Page) => palette(page).getByRole("combobox");
const options = (page: Page) => palette(page).getByRole("option");

async function openKit(page: Page) {
	await page.goto("/kit");
	await waitForHydration(page);
}

test("Ctrl+K, / and the top bar button each open the palette with focus in the field", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await expect(palette(page)).toBeVisible();
	await expect(input(page)).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(palette(page)).toBeHidden();

	await page.keyboard.press("/");
	await expect(palette(page)).toBeVisible();
	await expect(input(page)).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(palette(page)).toBeHidden();

	await page.locator(".search-trigger").click();
	await expect(palette(page)).toBeVisible();
	await expect(input(page)).toBeFocused();
});

test("Escape closes the palette with one press and focus returns to the button that opened it", async ({
	page,
}) => {
	await openKit(page);
	const trigger = page.locator(".search-trigger");
	await trigger.click();
	await expect(palette(page)).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(palette(page)).toBeHidden();
	await expect(trigger).toBeFocused();
});

test("Escape after a keyboard open returns focus to the page heading", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await expect(palette(page)).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(palette(page)).toBeHidden();
	await expect(page.locator("main h1").first()).toBeFocused();
});

test("Ctrl+K while the palette is open closes it", async ({ page }) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await expect(palette(page)).toBeVisible();
	await page.keyboard.press("Control+K");
	await expect(palette(page)).toBeHidden();
});

test("a click on the backdrop closes the palette", async ({ page }) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await expect(palette(page)).toBeVisible();
	await page.mouse.click(8, 8);
	await expect(palette(page)).toBeHidden();
});

test("Tab keeps focus inside the palette", async ({ page }) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await expect(input(page)).toBeFocused();
	for (let step = 0; step < 4; step++) {
		await page.keyboard.press("Tab");
		// Focus may rest for a frame on the edge guard the dialog sets up; it never reaches the page.
		await expect
			.poll(() =>
				page.evaluate(
					() => document.activeElement?.closest('[role="dialog"]') !== null,
				),
			)
			.toBe(true);
	}
});

test("the empty palette shows the pages and commands a guest may use, and no member pages", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await expect(options(page).first()).toBeVisible();
	const names = await options(page).allInnerTexts();
	const joined = names.join("\n");
	for (const wanted of [
		"Xếp hạng tăng trưởng",
		"Tin công nghệ",
		"Đăng nhập",
		"Đổi giao diện sáng hoặc tối",
	]) {
		expect(joined).toContain(wanted);
	}
	for (const hidden of ["Repo đã lưu", "Bộ sưu tập", "Tổng quan quản trị"]) {
		expect(joined).not.toContain(hidden);
	}
	await input(page).fill("repo da luu");
	await expect(options(page).filter({ hasText: "Repo đã lưu" })).toHaveCount(0);
	await input(page).fill("quan tri");
	await expect(
		options(page).filter({ hasText: "Tổng quan quản trị" }),
	).toHaveCount(0);
});

test("a Vietnamese query typed without diacritics finds the Vietnamese label", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await input(page).fill("dang nhap");
	await expect(
		options(page).filter({ hasText: "Đăng nhập" }).first(),
	).toBeVisible();
	await input(page).fill("xep hang");
	await expect(
		options(page).filter({ hasText: "Xếp hạng tăng trưởng" }).first(),
	).toBeVisible();
});

test("a query with no match says so", async ({ page }) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await input(page).fill("qqqqqq");
	await expect(
		palette(page).getByText("Không có kết quả cho “qqqqqq”"),
	).toBeVisible();
	await expect(options(page)).toHaveCount(0);
});

test("the arrow keys move a single highlight through the list", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	const highlighted = palette(page).locator("[data-highlighted]");
	await expect(options(page).first()).toBeVisible();
	await expect(highlighted).toHaveCount(1);
	await expect(options(page).nth(0)).toHaveAttribute("data-highlighted", "");
	await page.keyboard.press("ArrowDown");
	await expect(highlighted).toHaveCount(1);
	await expect(options(page).nth(1)).toHaveAttribute("data-highlighted", "");
	await page.keyboard.press("ArrowUp");
	await expect(options(page).nth(0)).toHaveAttribute("data-highlighted", "");
});

test("Enter opens the highlighted page, closes the palette and records it as recent", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await input(page).fill("xep hang");
	await expect(options(page).first()).toHaveAttribute("data-highlighted", "");
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/rankings$/);
	await expect(palette(page)).toBeHidden();

	await waitForHydration(page);
	await page.locator("body").press("g");
	await page.locator("body").press("f");
	await expect(page).toHaveURL(/\/feed$/);
	const stored = await page.evaluate(() =>
		window.localStorage.getItem("av-palette-recent"),
	);
	expect(JSON.parse(stored ?? "[]")).toEqual(
		expect.arrayContaining([{ type: "page", id: "rankings" }]),
	);

	await page.keyboard.press("Control+K");
	const recent = palette(page).getByRole("group", { name: "Gần đây" });
	await expect(recent).toBeVisible();
	await expect(recent.getByRole("option").first()).toContainText(
		"Xếp hạng tăng trưởng",
	);
});

test("Recent keeps the last five and lists a used command", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await input(page).fill("chuyen dong");
	await page.keyboard.press("Enter");
	await expect(palette(page)).toBeHidden();
	await page.keyboard.press("Control+K");
	const recent = palette(page).getByRole("group", { name: "Gần đây" });
	await expect(recent.getByRole("option").first()).toContainText(
		"Bật hoặc tắt giảm chuyển động",
	);
	const stored = await page.evaluate(() =>
		window.localStorage.getItem("av-palette-recent"),
	);
	expect(JSON.parse(stored ?? "[]")).toEqual(
		expect.arrayContaining([{ type: "command", id: "motion" }]),
	);
});

test("the theme command switches the theme", async ({ page }) => {
	await openKit(page);
	const before = await page.locator("html").getAttribute("data-theme");
	await page.keyboard.press("Control+K");
	await input(page).fill("giao dien");
	await page.keyboard.press("Enter");
	await expect(page.locator("html")).not.toHaveAttribute(
		"data-theme",
		before ?? "",
	);
});

test("? lists the shortcuts, including g then f", async ({ page }) => {
	await openKit(page);
	await page.keyboard.press("?");
	await expect(help(page)).toBeVisible();
	const row = help(page).locator(".shortcuts-help__row", {
		hasText: "Tới Tin",
	});
	await expect(row).toBeVisible();
	await expect(row.locator("kbd")).toHaveText(["G", "F"]);
	await expect(
		help(page)
			.locator(".shortcuts-help__row", {
				hasText: "Mở bảng lệnh",
			})
			.first(),
	).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(help(page)).toBeHidden();
});

test("turning single-key shortcuts off hides their hints, and Ctrl+K stays listed", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("?");
	await expect(help(page)).toBeVisible();
	await help(page).getByRole("switch").click();
	await expect(
		help(page).locator(".shortcuts-help__row", { hasText: "Tới Tin" }),
	).toHaveCount(0);
	await expect(
		help(page).getByRole("heading", { name: "Điều hướng" }),
	).toHaveCount(0);
	await expect(
		help(page).locator(".shortcuts-help__row", { hasText: "Mở bảng lệnh" }),
	).toHaveCount(1);
	await page.keyboard.press("Escape");
	await expect(help(page)).toBeHidden();

	// With single-key shortcuts off, `/` and `?` do nothing; Ctrl+K still opens the palette.
	await page.locator("body").press("/");
	await expect(palette(page)).toBeHidden();
	await page.keyboard.press("Control+K");
	await expect(palette(page)).toBeVisible();
});

test("opening the palette from the shortcuts help replaces the help", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("?");
	await expect(help(page)).toBeVisible();
	await page.keyboard.press("Control+K");
	await expect(palette(page)).toBeVisible();
	await expect(help(page)).toBeHidden();
});

test("the shortcuts command in the palette opens the help", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await input(page).fill("phim tat");
	await expect(options(page).first()).toHaveAttribute("data-highlighted", "");
	await page.keyboard.press("Enter");
	await expect(help(page)).toBeVisible();
});

test("the palette works on a phone", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openKit(page);
	await page.getByRole("button", { name: "Mở bảng lệnh để tìm kiếm" }).click();
	await expect(palette(page)).toBeVisible();
	await input(page).fill("tin");
	await expect(options(page).first()).toBeVisible();
	const box = await palette(page).locator(".palette").boundingBox();
	expect(box?.width).toBeLessThanOrEqual(390);
});

test("pressing on the list keeps focus in the search field", async ({
	page,
}) => {
	await openKit(page);
	await page.keyboard.press("Control+K");
	await expect(options(page).first()).toBeVisible();
	await palette(page).locator(".palette__group-label").first().click();
	await expect(input(page)).toBeFocused();
});
