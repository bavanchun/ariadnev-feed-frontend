import { expect, type Page, test as setup } from "@playwright/test";
import { waitForHydration } from "./hydration";
import { ADMIN_STATE_FILE, MEMBER_STATE_FILE } from "./session-states";

type Account = "member" | "admin";

/**
 * Signs in through the same path a person uses, against the backend's development sign-in. When
 * the backend runs with its development admin option, the GitHub stand-in asks which development
 * account signs in, and the account is chosen there; otherwise it signs in the member at once.
 */
async function signIn(page: Page, account: Account) {
	await page.goto("/sign-in");
	await waitForHydration(page);
	await page
		.locator('form[action="/auth/github"] button[type="submit"]')
		.click();
	const choice = page.locator(`button[name="account"][value="${account}"]`);
	await page.waitForURL(
		(url) =>
			url.pathname === "/home" || url.pathname === "/login/oauth/authorize",
	);
	if (new URL(page.url()).pathname === "/login/oauth/authorize") {
		await choice.click();
	} else if (account === "admin") {
		throw new Error(
			"The development sign-in did not offer the admin account: start the backend with --github-stand-in --dev-admin.",
		);
	}
	await page.waitForURL("**/home");
	await expect(page.locator(".user-trigger")).toBeVisible();
}

// Each setup writes the browser state of one account for the `signed-in-visual` project. The
// config runs only the setups whose state is not given as a ready-made file (E2E_MEMBER_STATE,
// E2E_ADMIN_STATE); the titles below are what it selects by.
setup("sign in as the development member", async ({ page }) => {
	await signIn(page, "member");
	await page.context().storageState({ path: MEMBER_STATE_FILE });
});

setup("sign in as the development admin", async ({ page }) => {
	await signIn(page, "admin");
	// The admin overview answers an admin with the page, not the 403 screen.
	const overview = await page.goto("/admin");
	expect(overview?.status()).toBe(200);
	await page.context().storageState({ path: ADMIN_STATE_FILE });
});
