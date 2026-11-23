import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";

const sections = [
	"actions-buttons",
	"actions-chips",
	"inputs-fields",
	"inputs-selection",
];

for (const theme of ["dark", "light"] as const) {
	for (const section of sections) {
		test(`the ${section} section has no accessibility violations in ${theme}`, async ({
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

// Base UI names a switch, checkbox or radio from its label only after hydration, and a span can
// not be named by a wrapping label at all, so the name has to be in the server HTML. Without
// JavaScript nothing can add it later, which makes this the strict form of the check.
test("every switch, checkbox and radio in the selection section is named in the server HTML", async ({
	browser,
}) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto("/kit");
	const controls = page.locator(
		'#kit-inputs-selection :is([role="switch"], [role="checkbox"], [role="radio"])',
	);
	expect(await controls.count()).toBeGreaterThanOrEqual(11);
	for (const control of await controls.all()) {
		await expect(control).toHaveAccessibleName(/\S/);
	}
	await context.close();
});
