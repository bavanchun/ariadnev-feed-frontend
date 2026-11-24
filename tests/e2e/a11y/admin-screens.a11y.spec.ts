import { type Page, test } from "@playwright/test";
import { waitForScreenSettled } from "../core/screen-settled";
import { expectNoAxeViolations } from "../support/axe";
import { waitForHydration } from "../support/hydration";

// Every admin kit entry, in both themes and at both sizes.

const entries = [
	"admin",
	"admin-sources",
	"admin-moderation",
	"admin-users",
	"admin-digests",
	"admin-ingestion",
	"admin-api",
	"admin-audit",
] as const;

const sizes = {
	desktop: { width: 1280, height: 900 },
	phone: { width: 390, height: 844 },
} as const;

for (const theme of ["dark", "light"] as const) {
	for (const [size, viewport] of Object.entries(sizes)) {
		for (const id of entries) {
			test(`the ${id} kit screen has no accessibility violations in ${theme} at ${size}`, async ({
				page,
				context,
				baseURL,
			}) => {
				await context.addCookies([
					{ name: "av-theme", value: theme, url: baseURL as string },
				]);
				await page.setViewportSize(viewport);
				await page.goto(`/kit/screens/${id}`);
				await waitForScreenSettled(page);
				await expectNoAxeViolations(page);
			});
		}
	}
}

// The layers the screens open: the source dialog, a user's sheet and, on a phone, the preview
// sheet of a moderation item.
const layers = [
	{
		id: "source dialog",
		entry: "admin-sources",
		size: "desktop",
		open: (page: Page) =>
			page.locator("[data-screen-region] .page-header button.bg-brand"),
		panel: "[data-dialog-panel]",
	},
	{
		id: "user sheet",
		entry: "admin-users",
		size: "desktop",
		open: (page: Page) =>
			page.locator("[data-screen-region] .adm-linkbtn:visible").first(),
		panel: "[data-sheet-panel]",
	},
	{
		id: "moderation preview sheet",
		entry: "admin-moderation",
		size: "phone",
		open: (page: Page) =>
			page.locator("[data-screen-region] .adm-q__main").first(),
		panel: "[data-sheet-panel]",
	},
] as const;

for (const theme of ["dark", "light"] as const) {
	for (const layer of layers) {
		test(`the ${layer.id} has no accessibility violations in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.setViewportSize(sizes[layer.size]);
			await page.goto(`/kit/screens/${layer.entry}`);
			await waitForScreenSettled(page);
			await waitForHydration(page);
			await layer.open(page).click();
			const panel = page.locator(layer.panel);
			await panel.waitFor();
			// The layer has finished entering before it is scanned.
			await panel.evaluate((node) =>
				Promise.all(
					node.getAnimations({ subtree: true }).map((a) => a.finished),
				),
			);
			await expectNoAxeViolations(page);
		});
	}
}
