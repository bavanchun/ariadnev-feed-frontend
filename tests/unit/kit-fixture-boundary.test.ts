import { readdirSync, readFileSync } from "node:fs";
import { join, posix, sep } from "node:path";
import { describe, expect, it } from "vitest";

// Fixtures are documentation for the kit: they reproduce the prototype's sample data so the
// kit's screens can be compared with it. Product code must never import them, or sample data
// would ship as if it were real. Only the kit's own code may.

const root = new URL("../../", import.meta.url).pathname;
const sourceRoot = join(root, "src");

type SourceFile = { path: string; text: string };

const fixtureFolder =
	/(?:^|\/)(?:kit-screens\/fixtures|features\/kit\/fixtures)\//;
const mayImportFixtures = /(?:^|\/)(?:kit-screens|features\/kit)\//;

function specifiers(text: string): string[] {
	const found: string[] = [];
	const pattern =
		/(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']|import\.meta\.glob\(\s*["']([^"']+)["']/g;
	for (const match of text.matchAll(pattern)) {
		found.push((match[1] ?? match[2]) as string);
	}
	return found;
}

/** The absolute-from-src form of an import, for aliases and relative paths. */
function resolveSpecifier(from: string, specifier: string): string {
	if (specifier.startsWith("#/")) return specifier.slice(2);
	if (specifier.startsWith("/src/")) return specifier.slice(5);
	if (specifier.startsWith(".")) {
		return posix.normalize(posix.join(posix.dirname(from), specifier));
	}
	return specifier;
}

/** Files outside the kit that import a fixture, with the import they make. */
function findFixtureImports(files: SourceFile[]): string[] {
	const violations: string[] = [];
	for (const file of files) {
		if (mayImportFixtures.test(file.path)) continue;
		for (const specifier of specifiers(file.text)) {
			if (fixtureFolder.test(`${resolveSpecifier(file.path, specifier)}`)) {
				violations.push(`${file.path} imports ${specifier}`);
			}
		}
	}
	return violations;
}

function sourceFiles(): SourceFile[] {
	return (readdirSync(sourceRoot, { recursive: true }) as string[])
		.map((path) => path.split(sep).join("/"))
		.filter((path) => /\.(?:ts|tsx)$/.test(path))
		.filter((path) => !path.startsWith("i18n/paraglide/"))
		.map((path) => ({
			path,
			text: readFileSync(join(sourceRoot, path), "utf8"),
		}));
}

describe("the fixture boundary", () => {
	it("fails on a product file that imports a kit-screens fixture", () => {
		const planted: SourceFile = {
			path: "features/feed/feed-list.tsx",
			text: 'import { items } from "#/features/feed/kit-screens/fixtures/items";',
		};
		expect(findFixtureImports([planted])).toHaveLength(1);
		expect(
			findFixtureImports([
				{
					path: "features/feed/feed-list.tsx",
					text: 'import { items } from "./kit-screens/fixtures/items";',
				},
			]),
		).toHaveLength(1);
	});

	it("fails on a product file that imports the kit's fixtures", () => {
		const planted: SourceFile = {
			path: "components/ui/display/stat.tsx",
			text: 'import { sample } from "#/features/kit/fixtures/sample-data";',
		};
		expect(findFixtureImports([planted])).toHaveLength(1);
	});

	it("fails on a glob that collects fixtures into product code", () => {
		const planted: SourceFile = {
			path: "lib/anything.ts",
			text: 'const all = import.meta.glob("/src/features/*/kit-screens/fixtures/*.ts");',
		};
		expect(findFixtureImports([planted])).toHaveLength(1);
	});

	it("lets kit-screens code and the kit itself import fixtures", () => {
		expect(
			findFixtureImports([
				{
					path: "features/feed/kit-screens/feed.screen.tsx",
					text: 'import { items } from "./fixtures/items";',
				},
				{
					path: "features/kit/sections/display-content.tsx",
					text: 'import { rows } from "../fixtures/display-content";',
				},
			]),
		).toEqual([]);
	});

	it("passes on the tree", () => {
		expect(findFixtureImports(sourceFiles())).toEqual([]);
	});

	it("scans a plausible set of files", () => {
		const files = sourceFiles();
		expect(files.length).toBeGreaterThan(50);
		expect(
			files.some(
				(file) => file.path === "features/kit/fixtures/sample-data.ts",
			),
		).toBe(true);
	});
});
