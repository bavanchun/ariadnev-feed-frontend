import { expect, test } from "@playwright/test";

const paths = [
	"/admin",
	"/admin/sources",
	"/admin/moderation",
	"/admin/digests",
	"/admin/users",
	"/admin/ingestion",
	"/admin/api",
	"/admin/audit",
];

for (const path of paths) {
	test(`${path} answers a visitor without the admin role with the 403 and is never cached`, async ({
		request,
	}) => {
		const response = await request.get(path);
		expect(response.status()).toBe(403);
		expect(response.headers()["cache-control"]).toBe("private, no-store");
	});
}

test("a guest on an admin route is offered sign-in that returns to the same page", async ({
	page,
}) => {
	await page.goto("/admin/sources");
	await expect(
		page.locator("a", { hasText: "Đăng nhập bằng tài khoản quản trị" }),
	).toHaveAttribute("href", "/sign-in?return=%2Fadmin%2Fsources");
});
