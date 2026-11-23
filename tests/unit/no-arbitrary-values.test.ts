import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

// A raw `p-[13px]` is how a design drifts from its tokens one class at a time. Tailwind's
// arbitrary values are allowed only when the bracket holds a token reference, such as
// `w-[var(--sidebar-w)]`, or a calc() made of token references. This test scans class
// strings in TypeScript and the @apply lines in CSS.

const root = new URL("../../", import.meta.url).pathname;
const sourceRoot = join(root, "src");
const generatedPrefixes = [
	"lib/api/generated/",
	"i18n/paraglide/",
	"routeTree.gen.ts",
];

const tokenReference = /^var\(--[a-z0-9-]+\)$/;
const tokenReferenceGlobal = /var\(--[a-z0-9-]+\)/g;

/** Value inside a bracket or parenthesis: a token, or calc() over tokens and plain numbers. */
function isTokenValue(inner: string): boolean {
	// An optional type hint such as `length:` precedes the value.
	const value = inner.replace(/^[a-z-]+:(?!:)/, "");
	if (tokenReference.test(value)) return true;
	const calc = /^calc\((.*)\)$/.exec(value);
	if (!calc) return false;
	const body = calc[1] as string;
	if (!body.includes("var(--")) return false;
	return /^[\d._+\-*/() ]*$/.test(body.replace(tokenReferenceGlobal, ""));
}

/** Splits a class on the colons that are not inside brackets or parentheses. */
function splitVariants(token: string): string[] {
	const parts: string[] = [];
	let depth = 0;
	let current = "";
	for (const char of token) {
		if (char === "[" || char === "(") depth++;
		if (char === "]" || char === ")") depth--;
		if (char === ":" && depth === 0) {
			parts.push(current);
			current = "";
		} else {
			current += char;
		}
	}
	parts.push(current);
	return parts;
}

/** Bracket groups of a string, each with the character that precedes it. */
function bracketGroups(text: string): { before: string; inner: string }[] {
	const groups: { before: string; inner: string }[] = [];
	for (let start = 0; start < text.length; start++) {
		if (text[start] !== "[") continue;
		let depth = 0;
		for (let end = start; end < text.length; end++) {
			if (text[end] === "[") depth++;
			if (text[end] === "]") depth--;
			if (depth === 0) {
				groups.push({
					before: text[start - 1] ?? "",
					inner: text.slice(start + 1, end),
				});
				start = end;
				break;
			}
		}
	}
	return groups;
}

function classViolations(token: string): string[] {
	const parts = splitVariants(token);
	const utility = (parts.at(-1) ?? "").replace(/^!|!$/g, "");
	const found: string[] = [];

	// A bracket after a hyphen is a value; after a slash, on a class shaped like a utility
	// (`bg-brand/[0.3]`, not a route path such as `files/[id]`), it is an opacity modifier.
	const isUtilityShaped = /^-?[a-z][a-z0-9]*(?:-[a-z0-9]+)+\//.test(utility);
	for (const { before, inner } of bracketGroups(utility)) {
		const isValue = before === "-" || (before === "/" && isUtilityShaped);
		if (isValue && !isTokenValue(inner)) found.push(token);
	}
	// An arbitrary property, `[mask-type:luminance]`, carries its value in the bracket.
	const property = /^\[[a-z-]+:(.+)\]$/.exec(utility);
	if (property && !isTokenValue(property[1] as string)) found.push(token);
	// The parenthesis shorthand takes a custom property only.
	for (const match of utility.matchAll(/-\(([^)]*)\)/g)) {
		if (!/^(?:[a-z-]+:)?--[a-z0-9-]+$/.test(match[1] as string)) {
			found.push(token);
		}
	}
	// Arbitrary breakpoints are raw widths.
	for (const variant of parts.slice(0, -1)) {
		if (/^(?:min|max)-\[/.test(variant)) found.push(token);
	}
	return [...new Set(found)];
}

function candidateClasses(text: string, isCss: boolean): string[] {
	const strings = isCss
		? [...text.matchAll(/@apply\s+([^;]*);/g)].map((m) => m[1] as string)
		: [...text.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/gs)].map(
				(m) => m[2] as string,
			);
	return strings.flatMap((value) => value.split(/\s+/).filter(Boolean));
}

function findArbitraryValues(text: string, isCss = false): string[] {
	return candidateClasses(text, isCss).flatMap(classViolations);
}

function sourceFiles(): string[] {
	return (readdirSync(sourceRoot, { recursive: true }) as string[])
		.map((path) => path.split(sep).join("/"))
		.filter((path) => /\.(?:ts|tsx|css)$/.test(path))
		.filter(
			(path) => !generatedPrefixes.some((prefix) => path.startsWith(prefix)),
		);
}

describe("the arbitrary-value scanner", () => {
	it("flags raw arbitrary values", () => {
		expect(findArbitraryValues('"p-[13px]"')).toEqual(["p-[13px]"]);
		expect(findArbitraryValues('"bg-[#fff]"')).toEqual(["bg-[#fff]"]);
		expect(findArbitraryValues('"w-[calc(100%-2rem)]"')).toHaveLength(1);
		expect(findArbitraryValues('"w-[calc(var(--a)+4px)]"')).toHaveLength(1);
		expect(findArbitraryValues('"hover:-m-[7px]"')).toHaveLength(1);
		expect(findArbitraryValues('"bg-brand/[0.3]"')).toHaveLength(1);
		expect(findArbitraryValues('"min-[900px]:p-4"')).toHaveLength(1);
		expect(findArbitraryValues('"[mask-type:luminance]"')).toHaveLength(1);
		expect(findArbitraryValues('"w-(100px)"')).toHaveLength(1);
		expect(findArbitraryValues("@apply p-[13px] flex;", true)).toEqual([
			"p-[13px]",
		]);
	});

	it("allows token references and calc over tokens", () => {
		expect(findArbitraryValues('"w-[var(--sidebar-w)]"')).toEqual([]);
		expect(findArbitraryValues('"-mt-[var(--topbar-h)]"')).toEqual([]);
		expect(findArbitraryValues('"w-[calc(var(--a)+var(--b))]"')).toEqual([]);
		expect(findArbitraryValues('"h-[calc(var(--topbar-h)*2)]"')).toEqual([]);
		expect(findArbitraryValues('"text-[length:var(--fs-md)]"')).toEqual([]);
		expect(findArbitraryValues('"w-(--sidebar-w)"')).toEqual([]);
		expect(findArbitraryValues('"[--x:var(--y)]"')).toEqual([]);
		expect(findArbitraryValues("@apply w-[var(--a)] flex;", true)).toEqual([]);
	});

	it("allows selector variants, which carry no design value", () => {
		expect(findArbitraryValues('"data-[state=open]:p-4"')).toEqual([]);
		expect(findArbitraryValues('"[&>svg]:size-4"')).toEqual([]);
		expect(findArbitraryValues('"group-[.is-on]:flex"')).toEqual([]);
		expect(findArbitraryValues('"/files/[id]"')).toEqual([]);
		expect(findArbitraryValues('"https://example.com/a[0]"')).toEqual([]);
	});
});

describe("source files", () => {
	it("contain no arbitrary value that is not a token reference", () => {
		const violations: string[] = [];
		for (const file of sourceFiles()) {
			const text = readFileSync(join(sourceRoot, file), "utf8");
			for (const found of findArbitraryValues(text, file.endsWith(".css"))) {
				violations.push(`${relative(root, join(sourceRoot, file))}: ${found}`);
			}
		}
		expect(violations).toEqual([]);
	});
});
