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
// strip in the same place, and the page header starting at the same point with the same width
// and gaps. Inside the header, the breadcrumbs, the title and the lead must start where the
// prototype puts them, set in the same type. Each route states whether the design gives it the
// strip and breadcrumbs, and where it gives neither, neither side may show them.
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
// default suite (`tests/e2e/account/account-screens.visual.spec.ts`), so this file checks only
// what the data cannot change.

type Route = {
	path: string;
	hash: string;
	/** The account strip sits above the header. */
	strip: boolean;
	/** The header starts with breadcrumbs. */
	crumbs: boolean;
};

// As the prototype's account screens build them: the strip on the account and notification
// screens, breadcrumbs on the collection and the import screen.
const routes: Route[] = [
	{ path: "/saved", hash: "saved", strip: false, crumbs: false },
	{ path: "/collections", hash: "collections", strip: false, crumbs: false },
	{
		path: "/collections/local-ai",
		hash: "collection-local-ai",
		strip: false,
		crumbs: true,
	},
	{ path: "/import-stars", hash: "import-stars", strip: false, crumbs: true },
	{ path: "/account", hash: "account", strip: true, crumbs: false },
	{
		path: "/account/preferences",
		hash: "account-prefs",
		strip: true,
		crumbs: false,
	},
	{
		path: "/account/api-keys",
		hash: "account-keys",
		strip: true,
		crumbs: false,
	},
	{ path: "/account/ai", hash: "account-ai", strip: true, crumbs: false },
	{
		path: "/account/privacy",
		hash: "account-privacy",
		strip: true,
		crumbs: false,
	},
	{ path: "/notifications", hash: "notifications", strip: true, crumbs: false },
];

const viewports: ViewportName[] = ["desktop", "phone"];

const same = (
	name: string,
	selector: string,
	box?: GeometryPair["box"],
): GeometryPair => ({ name, prototype: selector, product: selector, box });

/** The pair when the design has the element on this route, or an absence check when not. */
const where = (present: boolean, pair: GeometryPair): GeometryPair =>
	present ? pair : { ...pair, absent: true };

// Boxes are measured from the page's origin. An element whose size follows the data names only
// the edges the layout fixes.
const frame = ({ strip, crumbs }: Route): GeometryPair[] => [
	same("content column", ".acc-page", ["x", "y", "width"]),
	where(strip, same("account strip", ".acc-subnav")),
	where(strip, same("account strip tab", ".acc-subnav .tab", ["y", "height"])),
	same("page header", ".page-header", ["x", "y", "width"]),
	same("header text column", ".page-header__text", ["x", "y"]),
	where(
		crumbs,
		same("breadcrumbs", ".page-header .breadcrumbs", ["x", "y", "height"]),
	),
	same("title", ".page-header h1", ["x", "y"]),
	same("lead", ".page-header__text > .t-lead", ["x", "y"]),
];

for (const route of routes) {
	const { path, hash } = route;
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
						pairs: frame(route),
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
