import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";

for (const theme of ["dark", "light"] as const) {
	test(`the whole kit page has no accessibility violations in ${theme}`, async ({
		page,
		context,
		baseURL,
	}) => {
		await context.addCookies([
			{ name: "av-theme", value: theme, url: baseURL as string },
		]);
		await page.goto("/kit");
		// The contrast tables are drawn once the page has read the live tokens.
		await page
			.locator("#kit-colour .kit-token-table tbody tr")
			.first()
			.waitFor();
		await page.evaluate(() => document.fonts.ready);
		await expectNoAxeViolations(page);
	});
}
