import { defineConfig } from "vitest/config";

// Unit tests run in plain Node and do not load the Cloudflare or TanStack Start plugins.
export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		include: ["tests/unit/**/*.test.ts"],
		environment: "node",
	},
});
