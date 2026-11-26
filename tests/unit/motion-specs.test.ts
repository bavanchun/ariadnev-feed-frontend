import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The reduced-motion project runs only specs tagged @motion, and the default project skips
// them. A spec in the motion folder without the tag would run nowhere.

const folder = join(new URL("../e2e/motion", import.meta.url).pathname);

describe("motion specs", () => {
	it("tag every test with @motion", () => {
		const files = readdirSync(folder).filter((name) =>
			name.endsWith(".spec.ts"),
		);
		expect(files.length).toBeGreaterThan(0);
		for (const file of files) {
			const text = readFileSync(join(folder, file), "utf8");
			const titles = [...text.matchAll(/\btest\(\s*["'`]([^"'`]+)["'`]/g)].map(
				(match) => match[1] as string,
			);
			expect(titles.length, file).toBeGreaterThan(0);
			for (const title of titles)
				expect(title, `${file}: ${title}`).toContain("@motion");
		}
	});
});
