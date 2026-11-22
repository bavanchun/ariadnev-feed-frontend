import { defineConfig, devices } from "@playwright/test";

const port = 4173;

// The end-to-end tests run against the production build served by the Workers runtime.
// An already-running server on the port is an error, not something to reuse: the tests must
// hit the build they just made.
export default defineConfig({
	testDir: "./tests/e2e",
	forbidOnly: !!process.env.CI,
	retries: 0,
	reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL: `http://localhost:${port}`,
		// Vietnamese is the base locale; tests that need English ask for it explicitly.
		locale: "vi-VN",
		trace: "retain-on-failure",
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "pnpm build && pnpm preview",
		url: `http://localhost:${port}`,
		reuseExistingServer: false,
		timeout: 180_000,
	},
});
