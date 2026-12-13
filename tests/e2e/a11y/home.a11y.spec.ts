import { test } from "@playwright/test";
import { openKitBoard } from "../home/support";
import { expectNoAxeViolations } from "../support/axe";
import { waitForHydration } from "../support/hydration";
import { readyKitScreen } from "../support/kit-screen";

// The kit's bento section is the board's test bed; both modes in both themes.

for (const theme of ["dark", "light"] as const) {
	for (const mode of ["view", "edit"] as const) {
		test(`the bento board has no accessibility violations in ${mode} mode in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.setViewportSize({ width: 1440, height: 1800 });
			await page.goto("/kit");
			await waitForHydration(page);
			await openKitBoard(page);
			await page.locator("#kit-bento").evaluate((element) => {
				element.scrollIntoView({ block: "start" });
			});
			if (mode === "edit") {
				await page.locator("#kit-bento .core-home__edit").click();
				await page.locator("#kit-bento .bento.is-editing").waitFor();
			}
			await page.evaluate(() => document.fonts.ready);
			await expectNoAxeViolations(page, { include: "#kit-bento" });
		});
	}
}

// The home sample screen, the populated design, in both modes and both themes.
for (const theme of ["dark", "light"] as const) {
	for (const mode of ["view", "edit"] as const) {
		test(`the home sample screen has no accessibility violations in ${mode} mode in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.goto("/kit/screens/home");
			await waitForHydration(page);
			// The kit screen loads lazily and hydrates after the page; a click before then is lost.
			await page.locator(readyKitScreen).waitFor({ state: "attached" });
			await page
				.locator("[data-screen-region] .bento-tile .tile-content > *")
				.first()
				.waitFor();
			if (mode === "edit") {
				await page.locator("[data-screen-region] .core-home__edit").click();
				await page.locator("[data-screen-region] .bento.is-editing").waitFor();
			}
			await page.evaluate(() => document.fonts.ready);
			await expectNoAxeViolations(page, { include: "[data-screen-region]" });
		});
	}
}
