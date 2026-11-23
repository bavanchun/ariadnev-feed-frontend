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
	// `color(<space> ...)` writes a literal colour in a named space. `\b` before `color(` keeps
	// `background-color(`-like words and `color-mix(` out of this pattern.
	{
		name: "color() literal",
		pattern:
			/(?<![\w-])color\(\s*(?:srgb-linear|srgb|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz-d50|xyz-d65|xyz)\b/gi,
	},
];

// A mix of tokens adds no colour of its own, so `color-mix()` is allowed when every colour
// argument is a `var(--token)` or `transparent`; percentages and the `in <space>` keyword may
// accompany them. Anything else inside the mix, a literal colour above all, is not allowed.
const colourMix = /color-mix\(((?:[^()]|\([^()]*\))*)\)/gi;

function isTokenOnlyMix(args: string): boolean {
	const rest = args
		.replace(/var\(--[a-z0-9-]+\)/gi, "")
		.replace(
			/\bin\s+[a-z0-9-]+(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?/gi,
			"",
		)
		.replace(/\btransparent\b/gi, "")
		.replace(/[\d.]+%/g, "")
		.replace(/[\s,]/g, "");
	return rest === "";
}

function findRawColours(text: string): string[] {
	const found: string[] = [];
	const scanned = text.replace(colourMix, (mix, args: string) =>
		isTokenOnlyMix(args) ? "" : mix,
	);
	for (const { name, pattern } of colourPatterns) {
		for (const match of scanned.matchAll(pattern)) {
			found.push(`${name} "${match[0]}"`);
		}
	}
	return found;
}

// CSS named colours (the full keyword list). `transparent`, `currentColor` and the CSS-wide
// keywords are not colours of their own and stay allowed.
const namedColours = new Set(
	"aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen".split(
		" ",
	),
);

/**
 * Named colours used as a value in CSS: the text after a colon up to the next `;` or brace, with
 * comments, strings, urls and token references removed first, so a selector, a comment, a
 * quoted font name or a name like `--red-1` is never mistaken for a colour. Only CSS is scanned;
 * in TypeScript a colour name cannot be told from an ordinary word without false positives.
 */
function findNamedColours(css: string): string[] {
	const cleaned = css
		.replace(/\/\*[\s\S]*?\*\//g, "")
		.replace(/"[^"]*"|'[^']*'/g, '""')
		.replace(/url\([^)]*\)/gi, "url()")
		.replace(/var\(--[a-z0-9-]+\)/gi, "var()");
	const found: string[] = [];
	for (const declaration of cleaned.matchAll(/:\s*([^;{}]*)/g)) {
		for (const word of (declaration[1] ?? "").matchAll(
			/(?<![\w-])[a-z]+(?![\w-])/gi,
		)) {
			if (namedColours.has(word[0].toLowerCase()))
				found.push(`named colour "${word[0]}"`);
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

	it("finds color() literals in every colour space", () => {
		for (const space of [
			"srgb",
			"srgb-linear",
			"display-p3",
			"a98-rgb",
			"prophoto-rgb",
			"rec2020",
			"xyz",
			"xyz-d50",
			"xyz-d65",
		]) {
			expect(
				findRawColours(`color: color(${space} 0.2 0.4 0.6);`),
			).toHaveLength(1);
		}
		expect(
			findRawColours("color: COLOR( display-p3 1 0 0 / 50%);"),
		).toHaveLength(1);
	});

	it("does not mistake other words for a color() literal", () => {
		expect(
			findRawColours("color: var(--fg); border-color: var(--line-1);"),
		).toEqual([]);
		expect(findRawColours("const color = getColor(srgb);")).toEqual([]);
		expect(
			findRawColours("color-mix(in srgb, var(--brand) 6%, var(--surface-1))"),
		).toEqual([]);
	});

	it("allows a mix made only of tokens", () => {
		expect(
			findRawColours("color-mix(in oklab, var(--brand) 6%, var(--surface-1))"),
		).toEqual([]);
		expect(
			findRawColours("color-mix(in oklab, var(--tone) 32%, transparent)"),
		).toEqual([]);
	});

	it("still fails a mix that holds a literal colour", () => {
		expect(
			findRawColours("color-mix(in oklab, var(--brand) 6%, #fff)").length,
		).toBeGreaterThan(0);
		expect(
			findRawColours("color-mix(in oklab, var(--brand), rgb(0 0 0))").length,
		).toBeGreaterThan(0);
		expect(
			findRawColours("color-mix(in oklab, var(--brand), red)").length,
		).toBeGreaterThan(0);
	});

	it("still fails literals next to a token-only mix", () => {
		expect(
			findRawColours(
				"a { color: #fff; background: color-mix(in oklab, var(--x) 5%, transparent); }",
			),
		).toHaveLength(1);
	});

	it("leaves ids, import aliases and token references alone", () => {
		expect(findRawColours('href="#feed-list"')).toEqual([]);
		expect(findRawColours('import x from "#/lib/cn"')).toEqual([]);
		expect(findRawColours("color: var(--brand);")).toEqual([]);
		expect(findRawColours('className="bg-surface-1 text-fg"')).toEqual([]);
	});
});

describe("the named-colour scanner", () => {
	it("finds a named colour used as a CSS value", () => {
		expect(findNamedColours("a { color: red; }")).toHaveLength(1);
		expect(findNamedColours("a { border: 1px solid Blue }")).toHaveLength(1);
		expect(
			findNamedColours(
				"a { background: linear-gradient(to right, gold, var(--x)); }",
			),
		).toHaveLength(1);
	});

	it("lets transparent, currentColor and the CSS-wide keywords pass", () => {
		expect(
			findNamedColours(
				"a { color: currentColor; background: transparent; border-color: inherit; fill: initial; stroke: unset; outline-color: revert; }",
			),
		).toEqual([]);
	});

	it("ignores the word in a comment, a selector, a string or a token name", () => {
		expect(
			findNamedColours("/* red is not used */ a { color: var(--brand); }"),
		).toEqual([]);
		expect(findNamedColours(".red, a.red:hover { color: var(--fg); }")).toEqual(
			[],
		);
		expect(findNamedColours('a::after { content: "red"; }')).toEqual([]);
		expect(
			findNamedColours(
				"a { color: var(--red); background: var(--data-red-1); }",
			),
		).toEqual([]);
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
			const found = [
				...findRawColours(text),
				...(file.endsWith(".css") ? findNamedColours(text) : []),
			];
			for (const item of found) {
				violations.push(`${relative(root, join(sourceRoot, file))}: ${item}`);
			}
		}
		expect(violations).toEqual([]);
	});
});
