import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { expectNoRunningMotion, expectSpecMotion } from "../support/motion";

test("the palette opens and closes with opacity and scale over the dialog durations", async ({
	page,
}) => {
	// A page without waiting loops, so every animation seen belongs to the palette.
	await page.goto("/sign-in");
	await waitForHydration(page);
	await expectSpecMotion(page.locator("body"), async () => {
		await page.keyboard.press("Control+K");
		await expect(page.getByRole("dialog", { name: "Bảng lệnh" })).toBeVisible();
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("Escape");
		await expect(page.getByRole("dialog", { name: "Bảng lệnh" })).toBeHidden();
	});
});

test("@motion under reduced motion the palette opens and closes with nothing running", async ({
	page,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	await page.keyboard.press("Control+K");
	await expect(page.getByRole("dialog", { name: "Bảng lệnh" })).toBeVisible();
	await page.keyboard.press("ArrowDown");
	await expectNoRunningMotion(page);
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog", { name: "Bảng lệnh" })).toBeHidden();
	await page.keyboard.press("?");
	await expect(page.getByRole("dialog", { name: "Phím tắt" })).toBeVisible();
	await expectNoRunningMotion(page);
});
