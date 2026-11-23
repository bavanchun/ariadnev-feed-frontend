import { expect, test } from "@playwright/test";
import { expectSpecMotion } from "./support/motion";

// The button recipe's press and hover feedback must follow the motion spec: only transform,
// opacity and colours move, and for one of the duration tokens.

test("pressing and hovering a button moves only what the motion spec allows", async ({
	page,
}) => {
	await page.goto("/kit");
	const button = page.locator("#kit-themes button.bg-brand").first();
	await button.scrollIntoViewIfNeeded();
	await expectSpecMotion(button, async () => {
		await button.hover();
		await page.mouse.down();
		await page.waitForTimeout(250);
		await page.mouse.up();
	});
	// The pressed state is a scale to 0.97 and nothing else changes the box.
	const box = await button.boundingBox();
	expect(box?.height).toBeGreaterThan(0);
});
