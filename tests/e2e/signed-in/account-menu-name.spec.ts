import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";
import { waitForHydration } from "../support/hydration";

// Runs only in the `signed-in-visual` project. The account menu button shows the person's
// initials, so its name starts with them: what a reader sees is part of what they can say.
test("the account menu button's name starts with the initials it shows", async ({
	page,
}) => {
	await page.goto("/account");
	await waitForHydration(page);
	const button = page.locator(".user-trigger");
	await expect(button).toHaveAccessibleName("DE, Menu tài khoản");
	await expect(button).toHaveText("DE");
	await expectNoAxeViolations(page);
});
