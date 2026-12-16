import { expect, test } from "@playwright/test";

// These run with API_BASE_URL unset, which is how the production build is served in CI.

test("a page reads availability with the API unconfigured and no request leaves the app origin", async ({
	page,
	baseURL,
}) => {
	const appOrigin = new URL(baseURL ?? "").origin;
	const foreign: string[] = [];
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.protocol.startsWith("http") && url.origin !== appOrigin)
			foreign.push(request.url());
	});

	const response = await page.goto("/status");
	expect(response?.status()).toBe(200);
	await expect(page.getByTestId("status-message")).toBeVisible();
	await page.waitForLoadState("networkidle");
	expect(foreign).toEqual([]);

	// The server read the root document's availability while rendering and sent the answer with
	// the page: with no API configured, every feature is unavailable and nobody is signed in.
	const html = await (await page.request.get("/status")).text();
	for (const feature of ["feed", "me", "signIn", "rankings"]) {
		expect(html).toContain(`${feature}:"unavailable"`);
	}
	expect(html).toContain("queryKey:$R[");
	expect(html).toMatch(/\["root"\]/);
	expect(html).toMatch(/\["session"\]/);
});

test("the live rankings route returns 404 with no API and stays on the app origin", async ({
	page,
	baseURL,
}) => {
	const appOrigin = new URL(baseURL ?? "").origin;
	const foreign: string[] = [];
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.protocol.startsWith("http") && url.origin !== appOrigin)
			foreign.push(request.url());
	});

	await page.goto("/");
	await page.waitForLoadState("networkidle");
	const response = await page.evaluate(async () => {
		const result = await fetch("/api/live/rankings", { redirect: "manual" });
		return {
			status: result.status,
			url: result.url,
			cacheControl: result.headers.get("cache-control"),
		};
	});
	expect(new URL(response.url).origin).toBe(appOrigin);
	expect(response.status).toBe(404);
	expect(response.cacheControl).toBe("no-store");
	expect(foreign).toEqual([]);
});

test("client storage holds no token", async ({ page }) => {
	await page.goto("/");
	await page.waitForLoadState("networkidle");
	const stored = await page.evaluate(async () => {
		const entries: string[] = [];
		for (const storage of [localStorage, sessionStorage]) {
			for (let index = 0; index < storage.length; index += 1) {
				const key = storage.key(index) ?? "";
				entries.push(`${key}=${storage.getItem(key)}`);
			}
		}
		entries.push(document.cookie);
		for (const database of (await indexedDB.databases?.()) ?? [])
			entries.push(database.name ?? "");
		return entries.join("\n");
	});
	expect(stored).not.toMatch(
		/eyJ[\w-]+\.[\w-]+\.|bearer|access_token|refresh_token|id_token/i,
	);
	// The session cookie is HttpOnly, so script never sees it at all.
	expect(stored).not.toContain("__Host-av-session");
});

test("the browser bundles hold no server-only code or names", async ({
	request,
}) => {
	const html = await (await request.get("/")).text();
	const scripts = [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map(
		(match) => match[1] ?? "",
	);
	expect(scripts.length).toBeGreaterThan(0);
	for (const path of new Set(scripts)) {
		const body = await (await request.get(path)).text();
		for (const name of [
			"API_BASE_URL",
			"OIDC_CLIENT_SECRET",
			"__Host-av-session",
			"cloudflare:workers",
			"SessionObject",
		]) {
			expect(body, `${name} in ${path}`).not.toContain(name);
		}
	}
});

test.describe("state-changing requests", () => {
	test("a POST without the CSRF header gets 403 Problem Details", async ({
		request,
		baseURL,
	}) => {
		const response = await request.post("/_serverFn/anything", {
			headers: { Origin: new URL(baseURL ?? "").origin },
		});
		expect(response.status()).toBe(403);
		expect(response.headers()["content-type"]).toContain(
			"application/problem+json",
		);
		expect(await response.json()).toMatchObject({
			status: 403,
			title: "Forbidden",
		});
	});

	test("a POST from another origin gets 403", async ({ request }) => {
		const response = await request.post("/_serverFn/anything", {
			headers: { Origin: "https://evil.example", "X-CSRF-Token": "x" },
		});
		expect(response.status()).toBe(403);
	});

	test("a same-origin POST without a session cannot pass, whatever token it sends", async ({
		request,
	}) => {
		const response = await request.post("/_serverFn/anything", {
			headers: { "Sec-Fetch-Site": "same-origin", "X-CSRF-Token": "guess" },
		});
		expect(response.status()).toBe(403);
	});

	test("a GET is not subject to the check", async ({ request }) => {
		expect((await request.get("/")).status()).toBe(200);
	});
});

test.describe("response headers", () => {
	for (const path of ["/", "/kit", "/no-such-page"]) {
		test(`${path} carries the security headers and is not marked private`, async ({
			request,
		}) => {
			const response = await request.get(path);
			const headers = response.headers();
			expect(headers["x-content-type-options"]).toBe("nosniff");
			expect(headers["referrer-policy"]).toBe(
				"strict-origin-when-cross-origin",
			);
			expect(headers["content-security-policy"]).toBe("frame-ancestors 'none'");
			expect(headers["x-frame-options"]).toBe("DENY");
			// No session, so nothing about this response is private.
			expect(headers["cache-control"] ?? "").not.toContain("no-store");
		});
	}

	test("a refused request carries them too", async ({ request }) => {
		const headers = (await request.post("/x")).headers();
		expect(headers["x-content-type-options"]).toBe("nosniff");
		expect(headers["x-frame-options"]).toBe("DENY");
	});
});
