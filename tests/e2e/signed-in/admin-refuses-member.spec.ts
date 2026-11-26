import { expect, test } from "@playwright/test";
import { adminPages } from "#/features/admin/admin-screens";

// Runs only in the `signed-in-visual` project, with the stored session of a member (the
// development sign-in on a local backend, or the owner's real one). The member's roles come
// from the backend and hold no admin role, so every admin path answers 403 and is never cached.

for (const { path } of adminPages) {
	test(`${path} answers a signed-in member with the 403 and is never cached`, async ({
		request,
	}) => {
		const response = await request.get(path);
		expect(response.status()).toBe(403);
		expect(response.headers()["cache-control"]).toContain("private, no-store");
	});
}

test("the admin overview shows a signed-in member the 403 screen, with a way home and no admin sign-in offer", async ({
	page,
}) => {
	const response = await page.goto("/admin");
	expect(response?.status()).toBe(403);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Bảng này chỉ mở cho quản trị viên.",
	);
	await expect(
		page.getByText("Bạn đang đăng nhập với vai trò Thành viên."),
	).toBeVisible();
	await expect(page.locator("a", { hasText: "Về trang chủ" })).toBeVisible();
	await expect(
		page.locator("a", { hasText: "Đăng nhập bằng tài khoản quản trị" }),
	).toHaveCount(0);
});
