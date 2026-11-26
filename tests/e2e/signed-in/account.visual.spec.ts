import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";
import { compareWithPrototype, type ViewportName } from "../support/compare";
import { waitForHydration } from "../support/hydration";

// Runs only in the `signed-in-visual` project, which signs in against a local backend. Until
// each screen's API exists its live route shows the page header and the designed unavailable
// state, so the routes are compared with the prototype by their header frame (the title row
// and its place on the page); the populated screens are compared in the kit screens of the
// default suite.

const routes = [
	["/saved", "saved"],
	["/collections", "collections"],
	["/collections/local-ai", "collection-local-ai"],
	["/import-stars", "import-stars"],
	["/account", "account"],
	["/account/preferences", "account-prefs"],
	["/account/api-keys", "account-keys"],
	["/account/ai", "account-ai"],
	["/account/privacy", "account-privacy"],
	["/notifications", "notifications"],
] as const;

const viewports: ViewportName[] = ["desktop", "phone"];

for (const [path, hash] of routes) {
	for (const viewport of viewports) {
		for (const theme of ["dark", "light"] as const) {
			test(`${path} keeps the prototype's header frame in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				await compareWithPrototype({
					page,
					productPath: path,
					prototypeHash: hash,
					region: { product: ".page-header", prototype: ".page-header" },
					viewport,
					theme,
					locale: "vi",
					target: "account-route-frame",
					session: { role: "member" },
					freeze: true,
					masks: [
						{
							reason:
								"the title and lead carry the signed-in person's data, and the actions stay disabled until the API behind them exists",
							hide: true,
							product: [".page-header__text", ".page-header__actions"],
							prototype: [".page-header__text", ".page-header__actions"],
						},
					],
				});
			});
		}
	}

	test(`${path} has no accessibility violations`, async ({ page }) => {
		await page.goto(path);
		await waitForHydration(page);
		await expect(page.locator("h1")).toBeVisible();
		await expectNoAxeViolations(page);
	});
}
