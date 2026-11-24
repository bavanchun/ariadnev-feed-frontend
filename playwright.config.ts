import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 4173);
const prototypePort = Number(process.env.PROTOTYPE_PORT ?? 4174);

// The signed-in project needs a stored session, which CI does not have, so it exists only
// when asked for by name (`--project=signed-in-visual`) or with E2E_SIGNED_IN=1.
const signedIn =
	process.env.E2E_SIGNED_IN === "1" ||
	process.argv.some((argument) => argument.includes("signed-in-visual"));
const memberState = process.env.E2E_MEMBER_STATE ?? process.env.E2E_ADMIN_STATE;

// The runner gives each shard a fixed share of the machine and exports it here; unset keeps
// Playwright's own default.
const workersFromRunner = process.env.PLAYWRIGHT_WORKERS;
if (
	workersFromRunner &&
	!(/^[0-9]+$/.test(workersFromRunner) && Number(workersFromRunner) >= 1)
) {
	throw new Error(
		`PLAYWRIGHT_WORKERS must be a positive integer, got "${workersFromRunner}"`,
	);
}

// The end-to-end tests run against the production build served by the Workers runtime, next to
// a static server for the approved prototype. An already-running server on either port is an
// error, not something to reuse: the tests must hit the build they just made.
export default defineConfig({
	testDir: "./tests/e2e",
	forbidOnly: !!process.env.CI,
	retries: 0,
	...(workersFromRunner ? { workers: Number(workersFromRunner) } : {}),
	// The HTML report carries the prototype, product and diff images of every comparison.
	reporter: [["list"], ["html", { open: "never" }]],
	use: {
		baseURL: `http://localhost:${port}`,
		// Vietnamese is the base locale; tests that need English ask for it explicitly.
		locale: "vi-VN",
		trace: "retain-on-failure",
		// Chromium draws text with LCD sub-pixel antialiasing on Linux wherever the text sits on an
		// opaque layer, and with greyscale where it does not; macOS always uses greyscale, and the
		// design asks for it (-webkit-font-smoothing: antialiased). The prototype's sticky,
		// blurred top bar promotes its page into non-opaque layers while the product's page is one
		// opaque layer, so the two would differ on Linux only. Greyscale everywhere makes the
		// glyph pixels the same on every platform.
		launchOptions: { args: ["--disable-lcd-text"] },
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
			testIgnore: ["**/motion/**", "**/signed-in/**"],
			grepInvert: /@motion/,
		},
		{
			name: "reduced-motion",
			use: { ...devices["Desktop Chrome"], reducedMotion: "reduce" },
			testIgnore: ["**/signed-in/**"],
			grep: /@motion/,
		},
		...(signedIn
			? [
					{
						name: "signed-in-visual",
						use: {
							...devices["Desktop Chrome"],
							...(memberState ? { storageState: memberState } : {}),
						},
						testMatch: "**/signed-in/**/*.spec.ts",
					},
				]
			: []),
	],
	webServer: [
		{
			command: `pnpm build && pnpm exec vite preview --port ${port} --strictPort`,
			url: `http://localhost:${port}`,
			reuseExistingServer: false,
			timeout: 180_000,
		},
		{
			command: "node scripts/serve-prototype.mjs",
			url: `http://127.0.0.1:${prototypePort}`,
			env: { PROTOTYPE_PORT: String(prototypePort) },
			reuseExistingServer: false,
			timeout: 30_000,
		},
	],
});
