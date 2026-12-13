import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";

// Each layer of the kit is opened on arrival (`/kit?open=`), in both themes, and the whole page
// is checked with the layer open: a modal layer makes the page behind inert, and the layer's own
// colours, names and roles are what axe reads.
const layers = [
	{ open: "menu", selector: "[role=menu]" },
	{ open: "popover", selector: ".popover" },
	{ open: "tooltip", selector: "[role=tooltip]" },
	{ open: "dialog", selector: "[data-dialog-panel]" },
	{ open: "sheet", selector: "[data-sheet-panel]" },
	{ open: "toast", selector: ".toast" },
] as const;

for (const theme of ["dark", "light"] as const) {
	for (const layer of layers) {
		test(`the kit with the ${layer.open} open has no accessibility violations in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.goto(`/kit?open=${layer.open}`);
			await page.locator(layer.selector).first().waitFor({ state: "visible" });
			await page.evaluate(() => document.fonts.ready);
			// The layer has finished entering.
			await page.waitForTimeout(700);
			await expectNoAxeViolations(page);
		});
	}
}

test("the resting layers section has no accessibility violations", async ({
	page,
}) => {
	await page.goto("/kit");
	await page.locator("#kit-overlays-layers").waitFor();
	await page.evaluate(() => document.fonts.ready);
	await expectNoAxeViolations(page, { include: "#kit-overlays-layers" });
	await expectNoAxeViolations(page, { include: "#kit-overlays-feedback" });
});
