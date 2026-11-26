import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { waitForScreenSettled } from "./support/settled";

// The two flows of the member screens that are not a single press: the import steps, which move
// focus to each step's heading, and the one-time key reveal. Both run on the kit entries, which
// change nothing outside the page.

test("the import steps move forward and back with focus on the step heading", async ({
	page,
}) => {
	await page.goto("/kit/screens/import-stars");
	await waitForHydration(page);
	await waitForScreenSettled(page, ".acc-steps");
	const heading = page.locator("#acc-imp-h");

	await page.getByRole("button", { name: "Bắt đầu đọc star" }).click();
	await expect(heading).toBeFocused();
	await expect(heading).toHaveText("Đang đọc star từ GitHub");

	// The running step ends by itself in the review step.
	await expect(
		page.getByRole("heading", { level: 2, name: "Chọn repo để lưu" }),
	).toBeFocused();

	await page.getByRole("button", { name: /^Lưu \d+ repo$/ }).click();
	await expect(heading).toBeFocused();
	await expect(heading).toContainText("Đã lưu");

	await page.getByRole("button", { name: "Nhập lại", exact: true }).click();
	await expect(heading).toBeFocused();
	await expect(
		page.getByRole("button", { name: "Bắt đầu đọc star" }),
	).toBeVisible();
});

test("a new key is shown once, copied, and gone after Done", async ({
	page,
	context,
	baseURL,
}) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"], {
		origin: baseURL as string,
	});
	await page.goto("/kit/screens/account-api-keys");
	await waitForHydration(page);
	await waitForScreenSettled(page, ".acc-key");

	await page
		.locator(".page-header__actions")
		.getByRole("button", { name: "Tạo khoá" })
		.click();
	const create = page.getByRole("dialog");
	await create.getByRole("textbox", { name: "Tên khoá" }).fill("Test key");
	await create.getByRole("checkbox").first().check();
	await create.getByRole("button", { name: "Tạo khoá" }).click();

	const reveal = page.getByRole("dialog", { name: "Lưu khoá ngay bây giờ" });
	await expect(reveal).toBeVisible();
	const secret =
		(await reveal.locator(".acc-secret__value").textContent()) ?? "";
	expect(secret).toMatch(/^avf_/);

	// Done waits for the member to say the key is stored.
	const done = reveal.getByRole("button", { name: "Xong" });
	await expect(done).toBeDisabled();

	await reveal.getByRole("button", { name: "Sao chép" }).click();
	await expect
		.poll(() => page.evaluate(() => navigator.clipboard.readText()))
		.toBe(secret);

	await reveal
		.getByRole("checkbox", { name: "Tôi đã lưu khoá ở nơi an toàn" })
		.check();
	await expect(done).toBeEnabled();
	await done.click();
	await expect(reveal).toBeHidden();
	await expect(page.getByText(secret)).toHaveCount(0);
});
