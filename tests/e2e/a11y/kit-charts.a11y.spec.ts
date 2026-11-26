import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";

for (const theme of ["dark", "light"] as const) {
	test(`the charts have no accessibility violations in ${theme}`, async ({
		page,
		context,
		baseURL,
	}) => {
		await context.addCookies([
			{ name: "av-theme", value: theme, url: baseURL as string },
		]);
		await page.goto("/kit");
		await page.locator("#kit-charts .chart__plot").first().waitFor();
		await page.evaluate(() => document.fonts.ready);
		await expectNoAxeViolations(page, { include: "#kit-charts" });
		await expectNoAxeViolations(page, { include: "#kit-charts-meters" });
	});
}
