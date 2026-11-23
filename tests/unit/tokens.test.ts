import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The prototype is the approved design. Its tokens must reach the product unchanged, so this
// test reads both files and compares every custom property by scope, name and value.
const prototypeTokens = readFileSync(
	new URL("../../prototypes/depth-v2/tokens.css", import.meta.url),
	"utf8",
);
const productTokens = readFileSync(
	new URL("../../src/styles/tokens.css", import.meta.url),
	"utf8",
);

// Tokens that exist only for the prototype's own control strip. They have no product use.
const prototypeOnly = ["--z-proto", "--proto-band"];

function normalise(text: string): string {
	return text.replace(/\s+/g, " ").trim();
}

// The formatter writes hex digits in lower case and drops trailing zeros (0.10 becomes 0.1).
// Neither changes the colour, so values are compared in that form.
function normaliseValue(text: string): string {
	return normalise(text)
		.toLowerCase()
		.replace(/(\d+\.\d*?)0+(?=\D|$)/g, "$1")
		.replace(/(\d)\.(?=\D|$)/g, "$1");
}

/**
 * Parses a stylesheet of nested at-rules and style rules into a map keyed by
 * "<at-rule prefix> | <selector list> | <property>". Whitespace is collapsed, so only a real
 * difference in scope, name or value shows up.
 */
function parseDeclarations(css: string): Map<string, string> {
	const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const declarations = new Map<string, string>();
	const scopes: string[] = [];
	let buffer = "";
	let parenDepth = 0;

	for (const char of source) {
		if (char === "(") parenDepth++;
		if (char === ")") parenDepth--;

		if (parenDepth === 0 && char === "{") {
			scopes.push(normalise(buffer));
			buffer = "";
		} else if (parenDepth === 0 && char === "}") {
			flushDeclaration(buffer, scopes, declarations);
			scopes.pop();
			buffer = "";
		} else if (parenDepth === 0 && char === ";") {
			flushDeclaration(buffer, scopes, declarations);
			buffer = "";
		} else {
			buffer += char;
		}
	}
	return declarations;
}

function flushDeclaration(
	raw: string,
	scopes: string[],
	into: Map<string, string>,
): void {
	const text = normalise(raw);
	if (!text.startsWith("--")) return;
	const colon = text.indexOf(":");
	const property = text.slice(0, colon).trim();
	const value = normaliseValue(text.slice(colon + 1));
	const selectors = (scopes.at(-1) ?? "")
		.split(",")
		.map((selector) => normalise(selector))
		.sort()
		.join(", ");
	const atRules = scopes.slice(0, -1).join(" > ");
	into.set(`${atRules} | ${selectors} | ${property}`, value);
}

describe("design tokens", () => {
	const prototype = parseDeclarations(prototypeTokens);
	const product = parseDeclarations(productTokens);

	for (const key of [...prototype.keys()]) {
		if (prototypeOnly.some((name) => key.endsWith(`| ${name}`))) {
			prototype.delete(key);
		}
	}

	it("reads a plausible number of tokens from both files", () => {
		expect(prototype.size).toBeGreaterThan(250);
		expect(product.size).toBe(prototype.size);
	});

	it("declares every prototype token in the same scope with the same value", () => {
		const differences: string[] = [];
		for (const [key, value] of prototype) {
			const actual = product.get(key);
			if (actual !== value) {
				differences.push(`${key}: prototype "${value}", product "${actual}"`);
			}
		}
		expect(differences).toEqual([]);
	});

	it("declares no token that the prototype does not have", () => {
		const extra = [...product.keys()].filter((key) => !prototype.has(key));
		expect(extra).toEqual([]);
	});

	it("leaves out the prototype's own control-strip tokens", () => {
		for (const name of prototypeOnly) {
			expect(productTokens).not.toContain(`${name}:`);
		}
	});
});
