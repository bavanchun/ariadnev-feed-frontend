import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

test("the theme toggle switches the theme and remembers it", async ({
	page,
	context,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	const toggle = page
		.locator(".topbar")
		.getByRole("button", { name: "Chuyển sang giao diện sáng" });
	await toggle.click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	expect(
		(await context.cookies()).find((cookie) => cookie.name === "av-theme")
			?.value,
	).toBe("light");
	await expect(
		page
			.locator(".topbar")
			.getByRole("button", { name: "Chuyển sang giao diện tối" }),
	).toBeVisible();
	await page.reload();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("the language switch changes the language of the shell and survives a reload", async ({
	page,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	await expect(
		page.getByRole("navigation", { name: "Điều hướng chính" }),
	).toBeVisible();
	// Paraglide stores the choice and reloads the page.
	await page
		.getByRole("button", { name: "Tiếng Anh" })
		.click({ noWaitAfter: true });
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await expect(
		page.getByRole("navigation", { name: "Main navigation" }),
	).toBeVisible();
	await expect(
		page.locator(".sidebar").getByRole("link", { name: "Rankings" }),
	).toBeVisible();
	await page.reload();
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await expect(page).toHaveTitle("Depth v2 UI kit · AriadnevFeed");
});
