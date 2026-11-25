import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";
import { waitForHydration } from "../support/hydration";

for (const theme of ["dark", "light"] as const) {
	test(`the offline page has no accessibility violations in ${theme}`, async ({
		page,
		context,
		baseURL,
	}) => {
		await context.addCookies([
			{ name: "av-theme", value: theme, url: baseURL as string },
		]);
		await page.goto("/offline");
		await waitForHydration(page);
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
		await expectNoAxeViolations(page);
	});
}
