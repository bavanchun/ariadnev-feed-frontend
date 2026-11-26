import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

// Runs only in the `journey` project, against a local backend started with the development
// sign-in (see the README). Every test begins as a visitor.

async function startSignIn(
	page: import("@playwright/test").Page,
	returnPath?: string,
) {
	await page.goto(
		returnPath
			? `/sign-in?return=${encodeURIComponent(returnPath)}`
			: "/sign-in",
	);
	await waitForHydration(page);
	await page
		.locator('form[action="/auth/github"] button[type="submit"]')
		.click();
}

test("a return to another site lands on the home page", async ({
	page,
	baseURL,
}) => {
	// The sign-in page drops an unsafe value; a hand-made form post is checked by the server too.
	const response = await page.request.post("/auth/github", {
		headers: { Origin: new URL(baseURL ?? "").origin },
		form: { return: "https://evil.example" },
		maxRedirects: 0,
	});
	expect(response.status()).toBe(302);
	await page.goto(response.headers().location ?? "/");
	await page.waitForURL("**/home");
	expect(new URL(page.url()).hostname).not.toBe("evil.example");
});

test("a sign-in returns to the page it started from", async ({ page }) => {
	await startSignIn(page, "/feed");
	await page.waitForURL("**/feed");
	await expect(page.locator(".user-trigger")).toBeVisible();
});

test("opening the callback address a second time lands on expired and creates no session", async ({
	page,
	context,
}) => {
	let callbackUrl = "";
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.pathname === "/auth/callback") callbackUrl = request.url();
	});
	await startSignIn(page);
	await page.waitForURL("**/home");
	expect(callbackUrl).not.toBe("");

	// A second browser context has no session and no transaction cookie.
	const other = await context.browser()?.newContext();
	const second = await other?.newPage();
	await second?.goto(callbackUrl);
	await second?.waitForURL("**/sign-in?error=expired");
	const cookies = (await other?.cookies()) ?? [];
	expect(
		cookies.find((cookie) => cookie.name === "__Host-av-session"),
	).toBeUndefined();
	await other?.close();

	// The same browser, signed in already, also cannot reuse the address to get a second session.
	const before = (await context.cookies()).find(
		(c) => c.name === "__Host-av-session",
	)?.value;
	// The callback answers expired; the sign-in page then sends a signed-in member home.
	const replay = page.waitForResponse(
		(response) => response.url() === callbackUrl,
	);
	await page.goto(callbackUrl);
	const answer = await replay;
	expect(answer.status()).toBe(302);
	expect(answer.headers().location).toBe("/sign-in?error=expired");
	await page.waitForURL("**/home");
	const after = (await context.cookies()).find(
		(c) => c.name === "__Host-av-session",
	)?.value;
	expect(after).toBe(before);
});

test("the callback answers no-store", async ({ page }) => {
	const callback = page.waitForResponse(
		(response) => new URL(response.url()).pathname === "/auth/callback",
	);
	await startSignIn(page);
	expect((await callback).headers()["cache-control"]).toContain("no-store");
});
