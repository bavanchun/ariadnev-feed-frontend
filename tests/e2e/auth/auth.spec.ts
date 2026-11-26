import { expect, type Page, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

// A kit screen is loaded on demand: it is ready when the app has attached and the screen's own
// code has arrived, which is when the network has gone quiet.
async function settled(page: Page) {
	await waitForHydration(page);
	await page.waitForLoadState("networkidle");
}

test("sign-in shows GitHub off with its reason while sign-in is not connected", async ({
	page,
}) => {
	await page.goto("/sign-in");
	const github = page.getByRole("button", { name: "Tiếp tục với GitHub" });
	await expect(github).toBeDisabled();
	await expect(page.locator(".au-card")).toContainText(
		"chưa được kết nối trên máy chủ này",
	);
	await expect(
		page.getByRole("button", { name: "Tiếp tục với Google" }),
	).toBeDisabled();
	await expect(page.locator(".au-card")).toContainText(
		"Đăng nhập bằng email chưa có",
	);
});

test("sign-in posts to the GitHub start with the page to return to", async ({
	page,
}) => {
	await page.goto("/sign-in?return=%2Frankings");
	const form = page.locator('form[action="/auth/github"]');
	await expect(form).toHaveAttribute("method", "post");
	await expect(form.locator('input[name="return"]')).toHaveValue("/rankings");
	await expect(page.locator(".au-sub")).toContainText("Xếp hạng");
});

test("an unsafe return value is dropped", async ({ page }) => {
	await page.goto("/sign-in?return=%2F%2Fevil.example");
	await expect(page.locator('input[name="return"]')).toHaveCount(0);
	await expect(page.locator(".au-sub")).not.toContainText("evil");
});

test("a failed callback shows a banner", async ({ page }) => {
	await page.goto("/sign-in?error=access_denied");
	await expect(
		page.locator(".banner, [role=status], [role=alert]").first(),
	).toContainText("Đăng nhập chưa hoàn tất");
});

test("sign-up explains that GitHub creates the account and keeps email off", async ({
	page,
}) => {
	await page.goto("/sign-up");
	await expect(page.locator(".au-card")).toContainText("tạo tài khoản cho bạn");
	await expect(page.locator(".au-card")).toContainText(
		"Đăng ký bằng email chưa có",
	);
});

for (const path of ["/check-email", "/forgot-password", "/reset-password"]) {
	test(`${path} says it is not available yet and links back to sign-in`, async ({
		page,
	}) => {
		await page.goto(path);
		await expect(page.locator(".au-card .empty__title")).toBeVisible();
		await expect(page.locator(".au-card")).toContainText("Chưa có.");
		const back = page
			.locator(".au-card")
			.getByRole("link", { name: "Đăng nhập" });
		await expect(back).toHaveAttribute("href", "/sign-in");
	});
}

test("onboarding is for members: a visitor goes to sign-in and comes back", async ({
	page,
}) => {
	await page.goto("/onboarding");
	await expect(page).toHaveURL(/\/sign-in\?return=%2Fonboarding/);
});

test("a member of the kit's onboarding screen moves forward and back with focus on the step heading", async ({
	page,
}) => {
	await page.goto("/kit/screens/onboarding");
	await settled(page);
	await expect(page.locator(".ob-count")).toContainText("1");
	await page.getByRole("button", { name: "Tiếp tục" }).click();
	await expect(page.locator(".ob-h1")).toBeFocused();
	await expect(page.locator(".ob-h1")).toContainText("nguồn");
	await page.getByRole("button", { name: "Tiếp tục" }).click();
	await page.getByRole("button", { name: "Tiếp tục" }).click();
	await expect(page.locator(".ob-h1")).toBeFocused();
	await expect(page.getByRole("button", { name: /Hoàn tất/ })).toBeVisible();
	await page.getByRole("button", { name: "Quay lại" }).click();
	await expect(page.locator(".ob-h1")).toBeFocused();
	await expect(page.locator(".ob-step.is-current")).toHaveCount(1);
});

test("the kit's onboarding chips toggle and update the preview", async ({
	page,
}) => {
	await page.goto("/kit/screens/onboarding");
	await settled(page);
	await expect(page.locator(".ob-preview")).toContainText("Chưa chọn gì");
	const ai = page.getByRole("button", { name: "AI", exact: true });
	await ai.click();
	await expect(ai).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator(".ob-preview__count")).toBeVisible();
});

test("the strength meter on the kit's sign-up screen follows the password", async ({
	page,
}) => {
	await page.goto("/kit/screens/sign-up");
	await settled(page);
	const meter = page.locator(".au-meter");
	await expect(meter).toHaveAttribute("data-level", "0");
	await page.locator('input[name="new-password"]').fill("Fairly-Long-1");
	await expect(meter).toHaveAttribute("data-level", "3");
	await page.locator('input[name="new-password"]').fill("abc");
	await expect(meter).toHaveAttribute("data-level", "1");
});

test("field errors on the kit's sign-in screen are announced", async ({
	page,
}) => {
	await page.goto("/kit/screens/sign-in");
	await settled(page);
	await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
	await expect(page.getByRole("alert").first()).toContainText("Nhập email");
	await expect(page.locator('input[type="email"]')).toBeFocused();
	await expect(page.locator('input[type="email"]')).toHaveAttribute(
		"aria-invalid",
		"true",
	);
});

test("the kit's reset screen checks that the two passwords match", async ({
	page,
}) => {
	await page.goto("/kit/screens/reset-password");
	await settled(page);
	await page.locator('input[name="new-password"]').fill("Fairly-Long-12");
	await page.locator('input[name="confirm-password"]').fill("Different-Long-1");
	await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
	await expect(page.getByRole("alert").first()).toContainText("chưa khớp");
});

test("the kit's check-email screen waits 30 seconds between resends", async ({
	page,
}) => {
	await page.clock.install();
	await page.goto("/kit/screens/check-email");
	await settled(page);
	const resend = page.getByRole("button", { name: "Gửi lại thư" });
	await expect(resend).toBeEnabled();
	await resend.click();
	await page.clock.runFor(900);
	await expect(
		page.getByRole("button", { name: /Gửi lại sau 0:/ }),
	).toBeDisabled();
	await page.clock.runFor(31_000);
	await expect(page.getByRole("button", { name: "Gửi lại thư" })).toBeEnabled();
});
