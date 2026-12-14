import { defineConfig, devices } from "@playwright/test";
import { memberState } from "./tests/e2e/support/session-states";

const port = Number(process.env.E2E_PORT ?? 4173);
const prototypePort = Number(process.env.PROTOTYPE_PORT ?? 4174);

// The signed-in project needs a stored session, which CI does not have, so it exists only
// when asked for by name (`--project=signed-in-visual`) or with E2E_SIGNED_IN=1.
const signedIn =
	process.env.E2E_SIGNED_IN === "1" ||
	process.argv.some((argument) => argument.includes("signed-in-visual"));
// A ready-made session file for an account replaces its sign-in setup.
const setupsToRun = [
	...(process.env.E2E_MEMBER_STATE ? [] : ["development member"]),
	...(process.env.E2E_ADMIN_STATE ? [] : ["development admin"]),
];

// The journeys and the sign-in flow need a local backend with the development sign-in, which CI
// does not have, so they exist only when asked for by path or with E2E_BACKEND=1.
const backend =
	process.env.E2E_BACKEND === "1" ||
	process.argv.some(
		(argument) =>
			argument.includes("journey") || argument.includes("auth-flow"),
	);

// Worker processes load this file again without the command line, but with the runner's
// environment, so a choice made from the arguments is recorded there for them.
if (signedIn) process.env.E2E_SIGNED_IN = "1";
if (backend) process.env.E2E_BACKEND = "1";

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

// On a pull request whose changes cannot reach /kit or its prototype, CI sets
// E2E_SKIP_KIT_COMPARISONS=1 (decided by scripts/kit-comparison-inputs.mjs) and the design kit
// comparisons wait for the full run after the merge. Unset or 0 runs them.
const skipKitFromRunner = process.env.E2E_SKIP_KIT_COMPARISONS;
if (
	skipKitFromRunner !== undefined &&
	skipKitFromRunner !== "0" &&
	skipKitFromRunner !== "1"
) {
	throw new Error(
		`E2E_SKIP_KIT_COMPARISONS must be 0 or 1, got "${skipKitFromRunner}"`,
	);
}
const kitComparisons =
	skipKitFromRunner === "1" ? ["**/kit-*.visual.spec.ts"] : [];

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
			testIgnore: [
				"**/motion/**",
				"**/signed-in/**",
				"**/journey/**",
				"**/auth-flow/**",
				"**/support/*.setup.ts",
				...kitComparisons,
			],
			grepInvert: /@motion/,
		},
		{
			name: "reduced-motion",
			use: { ...devices["Desktop Chrome"], reducedMotion: "reduce" },
			testIgnore: [
				"**/signed-in/**",
				"**/journey/**",
				"**/auth-flow/**",
				"**/support/*.setup.ts",
				...kitComparisons,
			],
			grep: /@motion/,
		},
		...(backend
			? [
					{
						name: "journey",
						use: { ...devices["Desktop Chrome"] },
						testMatch: ["**/journey/**/*.spec.ts", "**/auth-flow/**/*.spec.ts"],
					},
				]
			: []),
		// Signs in through the development sign-in as the member and as the admin and writes the
		// states the signed-in project uses (`tests/e2e/support/session-states.ts`). The project
		// runs as the member; `admin.visual.spec.ts` switches to the admin state itself.
		...(signedIn && setupsToRun.length > 0
			? [
					{
						name: "signed-in-setup",
						use: { ...devices["Desktop Chrome"] },
						testMatch: "**/support/sign-in.setup.ts",
						grep: new RegExp(setupsToRun.join("|")),
					},
				]
			: []),
		...(signedIn
			? [
					{
						name: "signed-in-visual",
						use: {
							...devices["Desktop Chrome"],
							storageState: memberState,
						},
						...(setupsToRun.length > 0
							? { dependencies: ["signed-in-setup"] }
							: {}),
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
