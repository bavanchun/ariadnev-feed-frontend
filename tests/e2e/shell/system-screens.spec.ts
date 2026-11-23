import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

test("an unknown path answers 404 and shows the not-found screen", async ({
	page,
	request,
}) => {
	expect((await request.get("/no-such-page")).status()).toBe(404);
	await page.goto("/no-such-page");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Trang này rơi khỏi bảng xếp hạng.",
	);
	await expect(
		page.getByRole("navigation", { name: "Nơi nên bắt đầu" }),
	).toBeVisible();
	await expect(page.locator("a", { hasText: "Về trang chủ" })).toHaveAttribute(
		"href",
		"/",
	);
	await expect(page).toHaveTitle("Không tìm thấy trang · AriadnevFeed");
});

test("an admin route shows the 403 screen to a visitor who is not an admin", async ({
	page,
}) => {
	const response = await page.goto("/admin");
	expect(response?.status()).toBe(403);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Bảng này chỉ mở cho quản trị viên.",
	);
	// A guest is offered sign-in, and the way back is kept.
	await expect(
		page.locator("a", { hasText: "Đăng nhập bằng tài khoản quản trị" }),
	).toHaveAttribute("href", "/sign-in?return=%2Fadmin");
	await expect(page).toHaveTitle("Cần quyền quản trị · AriadnevFeed");
});

test("a failed load shows the error screen, and Try again loads the page", async ({
	page,
}) => {
	await page.goto("/kit/screens");
	await waitForHydration(page);
	// The kit page reads its token values through a server function; make that fail.
	await page.route("**/_serverFn/**", (route) =>
		route.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
	);
	await page.locator("a", { hasText: "Về bộ giao diện" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Màn hình này không dựng được.",
	);
	await page.unroute("**/_serverFn/**");
	await page.getByRole("button", { name: "Thử lại" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Bộ giao diện Depth v2",
	);
});

test("an unknown kit screen id gives the 404 and the index lists no screens of its own", async ({
	page,
	request,
}) => {
	expect((await request.get("/kit/screens/no-such-screen")).status()).toBe(404);
	await page.goto("/kit/screens");
	await expect(
		page.getByRole("heading", { level: 1, name: "Màn hình mẫu" }),
	).toBeVisible();
	await expect(
		page.locator('meta[name="robots"][content="noindex"]'),
	).toHaveCount(1);
});
