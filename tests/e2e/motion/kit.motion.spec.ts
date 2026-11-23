import { expect, test } from "@playwright/test";
import {
	expectNoRunningMotion,
	trackViewTransitions,
	viewTransitionCount,
} from "../support/motion";

// Run by the reduced-motion project, which sets the system preference.

test("@motion replaying the motion section does not animate", async ({
	page,
}) => {
	await trackViewTransitions(page);
	await page.goto("/kit");
	await page.locator("#kit-motion").waitFor();
	await page.getByRole("button", { name: /Chạy lại|Replay/ }).click();
	// The dots jump to their end at once.
	await expectNoRunningMotion(page);
	const first = page.locator(".kit-motion__dot").first();
	await expect(first).toHaveCSS("transform", /matrix/);
});

test("@motion the theme toggle does not start a view transition", async ({
	page,
}) => {
	await trackViewTransitions(page);
	await page.goto("/kit");
	await page.locator("#kit-themes").waitFor();
	await page
		.getByRole("button", { name: /Đổi giao diện|Switch theme/ })
		.click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	expect(await viewTransitionCount(page)).toBe(0);
	await expectNoRunningMotion(page);
});
