import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Layout in the prototype switches at specific widths. A screen reproduces a switch with a
// named breakpoint variant (`min-tablet:`, `max-laptop:`), because the arbitrary-value test
// forbids `min-[900px]:`. This test reads every width the prototype's CSS queries and fails
// when theme.css has no breakpoint for it.

const root = new URL("../../", import.meta.url).pathname;
const prototypeDir = join(root, "prototypes/depth-v2");

function prototypeStylesheets(): string[] {
	return (readdirSync(prototypeDir, { recursive: true }) as string[])
		.filter((path) => path.endsWith(".css"))
		.map((path) => join(prototypeDir, path));
}

/** Widths in pixels at which a breakpoint must exist. `max-width: 899px` switches at 900. */
function queriedBreakpoints(): Set<number> {
	const widths = new Set<number>();
	for (const file of prototypeStylesheets()) {
		const css = readFileSync(file, "utf8");
		// Only viewport queries count, not an element's own min-width property.
		for (const query of css.matchAll(/@media[^{]*/g)) {
			for (const match of query[0].matchAll(/\b(min|max)-width:\s*(\d+)px/g)) {
				const value = Number(match[2]);
				widths.add(match[1] === "max" ? value + 1 : value);
			}
		}
	}
	return widths;
}

const theme = readFileSync(join(root, "src/styles/theme.css"), "utf8");
const declared = new Map(
	[...theme.matchAll(/--breakpoint-([a-z-]+):\s*(\d+)px;/g)].map((match) => [
		Number(match[2]),
		match[1] as string,
	]),
);

describe("breakpoints", () => {
	it("reads a plausible set of widths from the prototype", () => {
		const widths = [...queriedBreakpoints()].sort((a, b) => a - b);
		expect(widths).toContain(768);
		expect(widths).toContain(1200);
		expect(widths.length).toBeGreaterThan(8);
	});

	it("declares a breakpoint for every width the prototype switches at", () => {
		const missing = [...queriedBreakpoints()]
			.filter((width) => !declared.has(width))
			.sort((a, b) => a - b);
		expect(missing).toEqual([]);
	});

	it("declares no breakpoint the prototype does not use", () => {
		const used = queriedBreakpoints();
		const extra = [...declared.keys()]
			.filter((width) => !used.has(width))
			.sort((a, b) => a - b);
		expect(extra).toEqual([]);
	});

	it("uses each name once", () => {
		expect(new Set(declared.values()).size).toBe(declared.size);
	});
});
