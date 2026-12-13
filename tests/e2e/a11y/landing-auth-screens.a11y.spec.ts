import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";
import { readyKitScreen } from "../support/kit-screen";

const entries = [
	["landing", ".wl-h1"],
	["sign-in", ".au-h1"],
	["sign-up", ".au-h1"],
	["check-email", ".au-h1"],
	["forgot-password", ".au-h1"],
	["reset-password", ".au-h1"],
	["onboarding", ".ob-h1"],
] as const;

for (const theme of ["dark", "light"] as const) {
	for (const [id, ready] of entries) {
		test(`the ${id} kit screen has no accessibility violations in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.goto(`/kit/screens/${id}`);
			await page.locator(`${readyKitScreen} ${ready}`).first().waitFor();
			await page.evaluate(() => document.fonts.ready);
			await expectNoAxeViolations(page);
		});
	}
}
