import { expect, test } from "@playwright/test";

// The home board is for members. A guest is sent to sign-in and brought back after it.

test("a guest who opens /home is redirected to sign-in with the way back kept", async ({
	page,
}) => {
	await page.goto("/home");
	await expect(page).toHaveURL(/\/sign-in\?return=%2Fhome$/);
});
