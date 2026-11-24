import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";

const pages = [
	["the /kit page with the shell", "/kit", "#kit-themes"],
	["the 404 screen", "/no-such-page", ".sx-h1"],
	["the 403 screen", "/admin", ".sx-h1"],
	["the kit's 404 sample screen", "/kit/screens/not-found", ".sx-h1"],
	["the kit's 403 sample screen", "/kit/screens/forbidden", ".sx-h1"],
	["the kit's error sample screen", "/kit/screens/error", ".sx-h1"],
	["the kit's screens index", "/kit/screens", "h1"],
] as const;

for (const theme of ["dark", "light"] as const) {
	for (const [name, path, ready] of pages) {
		test(`${name} has no accessibility violations in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.goto(path);
			await page.locator(ready).first().waitFor();
			await page.evaluate(() => document.fonts.ready);
			await expectNoAxeViolations(page);
		});
	}
}

test("the more sheet of the phone tab bar has no accessibility violations", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/kit");
	await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
	await page.locator(".tabbar").getByRole("button", { name: "Thêm" }).click();
	await page.getByRole("dialog").waitFor();
	await expectNoAxeViolations(page);
});
