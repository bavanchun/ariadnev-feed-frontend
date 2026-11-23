import { defineConfig } from "orval";

const input = { target: "./openapi/v1.json" };

// The client is generated from the committed contract and is never edited by hand.
// Only the fetch client and the Zod schemas are generated: the browser calls server
// functions, not the backend, so React Query hooks would never be used.
export default defineConfig({
	client: {
		input,
		output: {
			client: "fetch",
			mode: "split",
			target: "./src/lib/api/generated/client",
			schemas: "./src/lib/api/generated/model",
			clean: true,
			// Every request goes through the server-only wrapper in src/lib/api/client.ts.
			override: {
				mutator: { path: "./src/lib/api/client.ts", name: "apiFetch" },
			},
		},
	},
	schemas: {
		input,
		output: {
			client: "zod",
			mode: "single",
			target: "./src/lib/api/generated/schemas.ts",
			override: { zod: { version: 4 } },
		},
	},
});
