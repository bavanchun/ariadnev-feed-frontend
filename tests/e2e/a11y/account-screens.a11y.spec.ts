import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { waitForScreenSettled } from "../account/support/settled";
import { expectNoAxeViolations } from "../support/axe";
import { waitForHydration } from "../support/hydration";

// Every member screen's populated design, through its kit entry, and the dialogs opened from
// them, in both themes. No rule is switched off.

const entries = [
	["saved", ".acc-repo-link"],
	["collections", ".acc-coll-card"],
	["collection", ".acc-order__item"],
	["import-stars", ".acc-steps"],
	["account", ".acc-profile"],
	["account-preferences", "#acc-sec-feed"],
	["account-api-keys", ".acc-key"],
	["account-ai", ".acc-ai__item"],
	["account-privacy", ".acc-modes"],
	["notifications", ".acc-nrow"],
] as const;

async function open(
	page: Page,
	context: BrowserContext,
	baseURL: string | undefined,
	theme: "dark" | "light",
	id: string,
	ready: string,
) {
	await context.addCookies([
		{ name: "av-theme", value: theme, url: baseURL as string },
	]);
	await page.goto(`/kit/screens/${id}`);
	await waitForHydration(page);
	await waitForScreenSettled(page, ready);
}

for (const theme of ["dark", "light"] as const) {
	for (const [id, ready] of entries) {
		test(`the ${id} kit screen has no accessibility violations in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await open(page, context, baseURL, theme, id, ready);
			await expectNoAxeViolations(page);
		});
	}

	test(`the create collection dialog has no accessibility violations in ${theme}`, async ({
		page,
		context,
		baseURL,
	}) => {
		await open(page, context, baseURL, theme, "collections", ".acc-coll-card");
		await page
			.locator(".page-header__actions")
			.getByRole("button", { name: "Bộ sưu tập mới" })
			.click();
		await expect(
			page.getByRole("dialog", { name: "Bộ sưu tập mới" }),
		).toBeVisible();
		await expectNoAxeViolations(page);
	});

	test(`the create key dialog has no accessibility violations in ${theme}`, async ({
		page,
		context,
		baseURL,
	}) => {
		await open(page, context, baseURL, theme, "account-api-keys", ".acc-key");
		await page
			.locator(".page-header__actions")
			.getByRole("button", { name: "Tạo khoá" })
			.click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await expectNoAxeViolations(page);
	});

	test(`the revoke key confirmation has no accessibility violations in ${theme}`, async ({
		page,
		context,
		baseURL,
	}) => {
		await open(page, context, baseURL, theme, "account-api-keys", ".acc-key");
		await page
			.getByRole("button", { name: "Thao tác cho khoá “Raycast extension”" })
			.click();
		await page.getByRole("menuitem", { name: "Thu hồi khoá" }).click();
		await expect(
			page.getByRole("dialog", { name: "Thu hồi “Raycast extension”?" }),
		).toBeVisible();
		await expectNoAxeViolations(page);
	});
}
