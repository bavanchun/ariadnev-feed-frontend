import { expect, type Locator, test } from "@playwright/test";
import {
	expectNoRunningMotion,
	trackViewTransitions,
	viewTransitionCount,
} from "../support/motion";

/**
 * The server-rendered button exists before its click handler does. React puts its props on the
 * element when it hydrates it, so that marker is the signal that a click will be handled.
 */
async function hydrated(control: Locator): Promise<Locator> {
	await expect
		.poll(() =>
			control.evaluate((element) =>
				Object.keys(element).some((key) => key.startsWith("__reactProps$")),
			),
		)
		.toBe(true);
	return control;
}

// Run by the reduced-motion project, which sets the system preference.

test("@motion replaying the motion section does not animate", async ({
	page,
}) => {
	await trackViewTransitions(page);
	await page.goto("/kit");
	await page.locator("#kit-motion").waitFor();
	await (
		await hydrated(page.getByRole("button", { name: /Chạy lại|Replay/ }))
	).click();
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
	await (
		await hydrated(
			page.getByRole("button", { name: /Đổi giao diện|Switch theme/ }),
		)
	).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	expect(await viewTransitionCount(page)).toBe(0);
	await expectNoRunningMotion(page);
});
