import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";

// The public core routes, which show their unavailable state until their APIs exist.
const routes = [
	"/rankings",
	"/repos/astral-sh/uv",
	"/feed",
	"/feed/some-story",
	"/search?q=uv",
	"/compare",
	"/digest",
	"/digest/2026-11-22",
] as const;

for (const theme of ["dark", "light"] as const) {
	for (const path of routes) {
		test(`${path} has no accessibility violations in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.goto(path);
			await page.locator("main h1, main h2").first().waitFor();
			await page.evaluate(() => document.fonts.ready);
			await expectNoAxeViolations(page);
		});
	}
}
