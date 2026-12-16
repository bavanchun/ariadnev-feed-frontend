import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "../../src");
const marker = 'import "@tanstack/react-start/server-only"';

function sources(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory())
			return entry.name === "generated" ? [] : sources(path);
		return /\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".d.ts")
			? [path]
			: [];
	});
}

// What only the server may touch: the Workers runtime, the bindings, and the request function
// that holds the API base URL and the tokens.
const serverOnlyImports = [
	/^import (?!type\b)[^;]*from "cloudflare:workers"/m,
	/from "(#\/server\/bindings|\.\/bindings)"/,
	/from "(#\/lib\/api\/client|\.\/client)"/,
];

describe("server-only modules", () => {
	const files = sources(root).map((path) => ({
		name: relative(root, path),
		text: readFileSync(path, "utf8"),
	}));

	it("carries the build-time marker in every module that reaches the runtime or the client", () => {
		const unmarked = files
			.filter(({ text }) =>
				serverOnlyImports.some((pattern) => pattern.test(text)),
			)
			.filter(({ text }) => !text.includes(marker))
			.map(({ name }) => name);
		expect(unmarked).toEqual([]);
	});

	it("keeps tokens out of the code that runs in the browser", () => {
		const offenders = files
			.filter(
				({ name }) =>
					name.startsWith("lib/query/") || name.startsWith("routes/"),
			)
			.filter(({ text }) =>
				/accessToken|refreshToken|idToken|OIDC_CLIENT_SECRET/.test(text),
			)
			.map(({ name }) => name);
		expect(offenders).toEqual([]);
	});

	it("finds the modules it is meant to guard", () => {
		const names = files.map(({ name }) => name);
		expect(names).toEqual(
			expect.arrayContaining([
				"lib/api/client.ts",
				"server/bindings.ts",
				"server/live/rankings-stream.ts",
				"server/live/rankings-stream-runtime.ts",
				"server/middleware.ts",
			]),
		);
	});
});
