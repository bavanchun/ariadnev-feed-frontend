import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";
import {
	prepareProduct,
	viewports as sizes,
	type ViewportName,
} from "../support/compare";
import { expectSameGeometry, type GeometryPair } from "../support/geometry";
import { waitForHydration } from "../support/hydration";
import { openPrototype } from "../support/prototype";

// Runs only in the `signed-in-visual` project, which signs in against a local backend.
//
// What these checks prove: that each live account route sits in the prototype's frame. That
// means the same content column (standard or narrow width, gutters and padding), the account
// strip on the same routes in the same place, and the page header starting at the same point
// with the same width and gaps. Inside the header, the breadcrumbs, the title and the lead
// must start where the prototype puts them, set in the same type.
//
// What they leave out, and why there is no pixel comparison: on a live route the header holds
// data. The prototype's title, lead and meta show its sample member (a collection's name and
// description, "N repositories saved", the unread count), and the live route shows the signed-in
// person or the designed unavailable state of a screen whose API does not exist yet. The header
// actions follow the same data (a loaded collection has share, edit and more; the unavailable
// one has none). So the header's height, the title's and lead's widths, the actions and the
// strip's tab widths and scroll position differ on purpose, and a screenshot of the header
// differs by 20 to 50 % even where the frame is right. No tolerance separates layout from data
// there. The populated screens, every pixel included, are compared with the prototype in the
// default suite (`tests/e2e/visual/account-screens.visual.spec.ts`), so this file checks only
// what the data cannot change.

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

const same = (
	name: string,
	selector: string,
	box?: GeometryPair["box"],
): GeometryPair => ({ name, prototype: selector, product: selector, box });

// Boxes are measured from the page's origin. An element whose size follows the data names only
// the edges the layout fixes.
const frame: GeometryPair[] = [
	same("content column", ".acc-page", ["x", "y", "width"]),
	same("account strip", ".acc-subnav"),
	same("account strip tab", ".acc-subnav .tab", ["y", "height"]),
	same("page header", ".page-header", ["x", "y", "width"]),
	same("header text column", ".page-header__text", ["x", "y"]),
	same("breadcrumbs", ".page-header .breadcrumbs", ["x", "y", "height"]),
	same("title", ".page-header h1", ["x", "y"]),
	same("lead", ".page-header__text > .t-lead", ["x", "y"]),
];

for (const [path, hash] of routes) {
	for (const viewport of viewports) {
		for (const theme of ["dark", "light"] as const) {
			test(`${path} keeps the prototype's frame in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				const prototypePage = await page.context().newPage();
				try {
					await prototypePage.setViewportSize(sizes[viewport]);
					const [opened] = await Promise.all([
						openPrototype(prototypePage, {
							hash,
							theme,
							locale: "vi",
							session: { role: "member" },
							ready: ".page-header h1",
							freeze: true,
						}),
						prepareProduct(
							page,
							{ productPath: path, viewport, theme, locale: "vi" },
							".page-header h1",
						),
					]);
					// The font shim must have served the prototype's fonts, or every text box differs.
					expect(opened.fontRequests()).toBeGreaterThan(0);
					await Promise.all(
						[page, prototypePage].map((side) =>
							side.evaluate(() => window.scrollTo(0, 0)),
						),
					);
					await expectSameGeometry({
						prototypePage,
						productPage: page,
						prototypeRegion: null,
						productRegion: null,
						pairs: frame,
					});
				} finally {
					await prototypePage.close();
				}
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
