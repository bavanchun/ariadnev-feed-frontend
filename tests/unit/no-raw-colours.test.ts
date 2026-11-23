import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

// Colour values live in src/styles/tokens.css and nowhere else. A component that needs a
// colour reads a token, so a theme change reaches every screen and the light and dark
// themes cannot disagree. This test scans the source for any colour literal.

const root = new URL("../../", import.meta.url).pathname;
const sourceRoot = join(root, "src");

// Files that may hold raw values: the tokens themselves and font declarations. Generated
// code is rewritten from other sources and is not reviewed as product style.
const allowedFiles = new Set(["styles/tokens.css", "styles/fonts.css"]);
const generatedPrefixes = [
	"lib/api/generated/",
	"i18n/paraglide/",
	"routeTree.gen.ts",
];

const colourPatterns: { name: string; pattern: RegExp }[] = [
	// A hex colour of 3, 4, 6 or 8 digits that is not the start of a longer word or id.
	{
		name: "hex colour",
		pattern: /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![\w-])/gi,
	},
	{
		name: "colour function",
		pattern: /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/gi,
	},
];

function findRawColours(text: string): string[] {
	const found: string[] = [];
	for (const { name, pattern } of colourPatterns) {
		for (const match of text.matchAll(pattern)) {
			found.push(`${name} "${match[0]}"`);
		}
	}
	return found;
}

function sourceFiles(): string[] {
	return (readdirSync(sourceRoot, { recursive: true }) as string[])
		.map((path) => path.split(sep).join("/"))
		.filter((path) => /\.(?:ts|tsx|css)$/.test(path))
		.filter((path) => !allowedFiles.has(path))
		.filter(
			(path) => !generatedPrefixes.some((prefix) => path.startsWith(prefix)),
		);
}

describe("the colour scanner", () => {
	it("finds hex colours of every length and colour functions", () => {
		expect(findRawColours("color: #fff;")).toHaveLength(1);
		expect(findRawColours("color: #A3E635;")).toHaveLength(1);
		expect(findRawColours("color: #A3E63580;")).toHaveLength(1);
		expect(findRawColours("fill=#abcd")).toHaveLength(1);
		expect(findRawColours("rgb(0 0 0)")).toHaveLength(1);
		expect(findRawColours("background: rgba(0, 0, 0, 0.5)")).toHaveLength(1);
		expect(findRawColours("hsl(10 20% 30%)")).toHaveLength(1);
		expect(findRawColours("oklch(0.7 0.1 200)")).toHaveLength(1);
		expect(findRawColours("color-mix(in oklab, red, blue)")).toHaveLength(1);
	});

	it("leaves ids, import aliases and token references alone", () => {
		expect(findRawColours('href="#feed-list"')).toEqual([]);
		expect(findRawColours('import x from "#/lib/cn"')).toEqual([]);
		expect(findRawColours("color: var(--brand);")).toEqual([]);
		expect(findRawColours('className="bg-surface-1 text-fg"')).toEqual([]);
	});
});

describe("source files", () => {
	it("scans a plausible set of files", () => {
		expect(sourceFiles().length).toBeGreaterThan(3);
		expect(sourceFiles()).toContain("styles/base.css");
	});

	it("contain no colour literal outside tokens.css and fonts.css", () => {
		const violations: string[] = [];
		for (const file of sourceFiles()) {
			const text = readFileSync(join(sourceRoot, file), "utf8");
			for (const found of findRawColours(text)) {
				violations.push(`${relative(root, join(sourceRoot, file))}: ${found}`);
			}
		}
		expect(violations).toEqual([]);
	});
});
