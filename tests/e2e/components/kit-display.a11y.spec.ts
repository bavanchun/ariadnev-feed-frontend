import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";

for (const theme of ["dark", "light"] as const) {
	for (const section of ["display-content", "display-status"] as const) {
		test(`the ${section} kit section has no accessibility violations in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.goto("/kit");
			await page.locator(`#kit-${section}`).waitFor();
			await page.evaluate(() => document.fonts.ready);
			await expectNoAxeViolations(page, { include: `#kit-${section}` });
		});
	}
}
