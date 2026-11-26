import { expect, test as setup } from "@playwright/test";
import { waitForHydration } from "./hydration";

/** Where the signed-in storage state is written; git ignores the folder. */
export const MEMBER_STATE = ".auth/member.json";

// Signs in through the same path a person uses, against the backend's development sign-in, and
// keeps the browser state for the `signed-in-visual` project.
setup("sign in as the development member", async ({ page }) => {
	await page.goto("/sign-in");
	await waitForHydration(page);
	await page
		.locator('form[action="/auth/github"] button[type="submit"]')
		.click();
	await page.waitForURL("**/home");
	await expect(page.locator(".user-trigger")).toBeVisible();
	await page.context().storageState({ path: MEMBER_STATE });
});
