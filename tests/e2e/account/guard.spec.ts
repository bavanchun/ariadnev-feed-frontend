import { expect, test } from "@playwright/test";

// Every member screen sends a guest to sign-in and keeps the way back in `return`.
const routes = [
	"/saved",
	"/collections",
	"/collections/c1",
	"/import-stars",
	"/account",
	"/account/preferences",
	"/account/api-keys",
	"/account/ai",
	"/account/privacy",
	"/notifications",
];

for (const route of routes) {
	test(`a guest on ${route} goes to sign-in and returns afterwards`, async ({
		page,
	}) => {
		await page.goto(route);
		await expect(page).toHaveURL(
			`/sign-in?return=${encodeURIComponent(route)}`,
		);
	});
}

test("a guest on an address that cannot be a collection is still sent to sign-in", async ({
	page,
}) => {
	await page.goto("/collections/not%20an%20id");
	await expect(page).toHaveURL(/\/sign-in\?return=/);
});
