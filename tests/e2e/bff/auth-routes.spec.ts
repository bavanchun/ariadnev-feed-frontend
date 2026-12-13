import { expect, test } from "@playwright/test";

// These run with API_BASE_URL unset, as in CI: the sign-in routes must answer safely when sign-in
// is not connected, and never leave a cache or a cookie behind.

test.describe("sign-in routes without a backend", () => {
	test("the sign-in start answers unavailable and sets no cookie", async ({
		request,
		baseURL,
	}) => {
		const response = await request.post("/auth/github", {
			headers: { Origin: new URL(baseURL ?? "").origin },
			form: { return: "/feed" },
			maxRedirects: 0,
		});
		expect(response.status()).toBe(302);
		expect(response.headers().location).toBe("/sign-in?error=unavailable");
		expect(response.headers()["cache-control"]).toContain("no-store");
		expect(response.headers()["set-cookie"]).toBeUndefined();
	});

	test("the sign-in start needs no token but still refuses another origin", async ({
		request,
	}) => {
		const response = await request.post("/auth/github", {
			headers: { Origin: "https://evil.example" },
			maxRedirects: 0,
		});
		expect(response.status()).toBe(403);
	});

	test("the callback answers unavailable, with no-store and a cleared cookie", async ({
		request,
	}) => {
		const response = await request.get("/auth/callback?code=x&state=y", {
			maxRedirects: 0,
		});
		expect(response.status()).toBe(302);
		// Sign-in is not configured, so the answer is unavailable before any transaction is looked for.
		expect(response.headers().location).toBe("/sign-in?error=unavailable");
		expect(response.headers()["cache-control"]).toContain("no-store");
		expect(response.headers()["set-cookie"]).toContain("__Host-av-auth=;");
	});

	test("the other state-changing auth routes still need the origin and the session's token", async ({
		request,
		baseURL,
	}) => {
		expect((await request.post("/auth/callback")).status()).toBe(403);
		expect(
			(
				await request.fetch("/auth/callback", {
					method: "POST",
					headers: { Origin: new URL(baseURL ?? "").origin },
				})
			).status(),
		).toBe(403);
		expect(
			(
				await request.post("/auth/sign-out", {
					headers: { Origin: new URL(baseURL ?? "").origin },
				})
			).status(),
		).toBe(403);
	});
});
