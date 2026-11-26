import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

// Runs only in the `journey` project against a backend started with the development sign-in.
// One signed-in person goes through the whole path, and the security checks run inside it.

test("sign in, use the app, sign out", async ({ page, context, baseURL }) => {
	const appOrigin = new URL(baseURL ?? "").origin;
	const issuer = process.env.OIDC_ISSUER;
	if (!issuer) throw new Error("OIDC_ISSUER must be set for the journey.");
	const issuerOrigin = new URL(issuer).origin;
	// The sign-in sends the browser to the issuer and, from there, to the provider the issuer
	// names. Only those top-level navigations are expected; the provider's origin is read from
	// the issuer's own redirect, not written down.
	const upstreamOrigins = new Set<string>();
	let signingIn = false;
	const foreign: { url: string; navigation: boolean; signingIn: boolean }[] =
		[];
	const bodies: string[] = [];
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.protocol.startsWith("http") && url.origin !== appOrigin)
			foreign.push({
				url: request.url(),
				navigation: request.isNavigationRequest(),
				signingIn,
			});
	});
	page.on("response", (response) => {
		const location = response.headers().location;
		if (
			new URL(response.url()).origin === issuerOrigin &&
			response.status() >= 300 &&
			response.status() < 400 &&
			location
		)
			upstreamOrigins.add(new URL(location, response.url()).origin);
	});
	page.on("response", async (response) => {
		if (new URL(response.url()).origin !== appOrigin) return;
		const type = response.headers()["content-type"] ?? "";
		if (/text|json|javascript/.test(type))
			bodies.push(await response.text().catch(() => ""));
	});

	await page.goto("/sign-in");
	await waitForHydration(page);
	signingIn = true;
	await page
		.locator('form[action="/auth/github"] button[type="submit"]')
		.click();
	await page.waitForURL("**/home");
	signingIn = false;
	await waitForHydration(page);

	// The avatar menu opens and shows the account links.
	await page.locator(".user-trigger").click();
	await expect(page.getByRole("menuitem").first()).toBeVisible();
	await page.keyboard.press("Escape");

	// The account profile shows the person.
	await page.goto("/account");
	await waitForHydration(page);
	await expect(page.locator(".acc-me__name")).not.toBeEmpty();

	// A member route opens; the admin area is forbidden for everyone.
	await page.goto("/saved");
	await expect(page.locator(".page-header")).toBeVisible();
	await page.goto("/admin");
	await expect(page.locator(".sx-h1")).toBeVisible();

	// The session cookie: __Host- prefix, HttpOnly, Secure, SameSite=Lax, Path=/, no Domain.
	const session = (await context.cookies()).find(
		(cookie) => cookie.name === "__Host-av-session",
	);
	expect(session).toBeDefined();
	expect(session).toMatchObject({
		httpOnly: true,
		secure: true,
		sameSite: "Lax",
		path: "/",
	});
	expect(session?.domain.startsWith(".")).toBe(false);

	// No token in script-readable storage, and none in anything the server sent.
	const stored = await page.evaluate(async () => {
		const entries: string[] = [document.cookie];
		for (const storage of [localStorage, sessionStorage])
			for (let index = 0; index < storage.length; index += 1)
				entries.push(storage.getItem(storage.key(index) ?? "") ?? "");
		for (const database of (await indexedDB.databases?.()) ?? [])
			entries.push(database.name ?? "");
		return entries.join("\n");
	});
	expect(stored).not.toMatch(
		/eyJ[\w-]+\.[\w-]+\.|access_token|refresh_token|id_token/i,
	);
	for (const body of bodies)
		expect(body).not.toMatch(/eyJ[\w-]+\.[\w-]+\.[\w-]+/);
	// Every other request the browser made went to the app's own origin: a script or fetch
	// outside the sign-in navigations never reaches the issuer or anyone else.
	const unexpected = foreign
		.filter((request) => {
			const { origin } = new URL(request.url);
			return !(
				request.navigation &&
				request.signingIn &&
				(origin === issuerOrigin || upstreamOrigins.has(origin))
			);
		})
		.map((request) => request.url);
	expect(unexpected).toEqual([]);

	// Every page rendered with a session is private.
	const withSession = await page.request.get("/home");
	expect(withSession.headers()["cache-control"]).toContain("no-store");

	// Sign out: the session is gone, and the old cookie is a guest.
	const old = session?.value ?? "";
	await page.goto("/account");
	await waitForHydration(page);
	await page.getByRole("button", { name: "Đăng xuất" }).first().click();
	await page.waitForURL(
		(url) => url.origin === appOrigin && url.pathname === "/",
	);
	expect(
		(await context.cookies()).find(
			(cookie) => cookie.name === "__Host-av-session",
		),
	).toBeUndefined();

	await context.addCookies([
		{ name: "__Host-av-session", value: old, url: appOrigin, secure: true },
	]);
	await page.goto("/home");
	await page.waitForURL("**/sign-in**");
});
