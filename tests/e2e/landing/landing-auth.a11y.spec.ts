import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";

// Onboarding is for members and nobody can sign in without the backend, so its route sends a
// visitor to sign-in; its populated design is covered by the kit screen checks.
const pages = [
	["the landing page", "/", ".wl-h1"],
	["the sign-in page", "/sign-in", ".au-h1"],
	[
		"the sign-in page with a failed callback",
		"/sign-in?error=access_denied",
		".au-h1",
	],
	["the sign-up page", "/sign-up", ".au-h1"],
	["the check-email page", "/check-email", ".au-h1"],
	["the forgot-password page", "/forgot-password", ".au-h1"],
	["the reset-password page", "/reset-password", ".au-h1"],
	["the onboarding route for a visitor", "/onboarding", ".au-h1"],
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
