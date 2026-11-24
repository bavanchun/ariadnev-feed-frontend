import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { expectNoRunningMotion, trackViewTransitions } from "../support/motion";
import { openKitBoard } from "./support";

// Run by the reduced-motion project, which sets the system preference: edits apply with nothing
// animating longer than a millisecond.

const section = "#kit-bento";

test("@motion edits to the board apply with no animation longer than 1 ms", async ({
	page,
}) => {
	await trackViewTransitions(page);
	await page.setViewportSize({ width: 1440, height: 1800 });
	await page.goto("/kit");
	await waitForHydration(page);
	await openKitBoard(page);
	await page.locator(section).evaluate((element) => {
		element.scrollIntoView({ block: "start" });
	});
	await page.evaluate(
		(key) => localStorage.removeItem(key),
		"av-home-layout:v1:kit",
	);
	await page.locator(`${section} .core-home__edit`).click();
	await page.locator(`${section} .bento.is-editing`).waitFor();
	await expectNoRunningMotion(page);

	// A keyboard resize, then a removal: both are instant.
	await page
		.locator(`${section} [data-focus-key="bento-resize:pulse"]`)
		.focus();
	await page.keyboard.press("ArrowRight");
	await expect(
		page.locator(`${section} .bento-tile[data-id="pulse"]`),
	).toHaveAttribute("data-w", "5");
	await expectNoRunningMotion(page);

	await page
		.locator(`${section} [data-focus-key="bento-remove:digest"]`)
		.click();
	await expect(
		page.locator(`${section} .bento-tile[data-id="digest"]`),
	).toHaveCount(0);
	await expectNoRunningMotion(page);
});
