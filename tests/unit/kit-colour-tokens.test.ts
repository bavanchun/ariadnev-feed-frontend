import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
	readRadii,
	readThemeColours,
} from "../../src/features/kit/colour-tokens";

const css = readFileSync(
	new URL("../../src/styles/tokens.css", import.meta.url),
	"utf8",
);
const sectionSource = readFileSync(
	new URL("../../src/features/kit/sections/colour.tsx", import.meta.url),
	"utf8",
);

describe("kit token values read from the stylesheet", () => {
	const { dark, light } = readThemeColours(css);

	it("reads the values the dark and light themes declare", () => {
		expect(dark["--brand"]).toEqual({ r: 59, g: 232, b: 255, a: 1 });
		expect(light["--bg"]).toEqual({ r: 244, g: 245, b: 247, a: 1 });
		expect(dark["--line-1"]?.a).toBeCloseTo(0.07);
	});

	it("lets light inherit what it does not override", () => {
		expect(light["--fill-1"]).toEqual(dark["--fill-1"]);
	});

	it("reads every token the colour tables list, in both themes", () => {
		// Token rows and pair rows are arrays that open with a token name or two.
		const names = new Set(
			[...sectionSource.matchAll(/\[\s*"(--[\w-]+)"(?:,\s*"(--[\w-]+)")?/g)]
				.flatMap((match) => [match[1], match[2]])
				.filter(Boolean),
		);
		expect(names.size).toBeGreaterThanOrEqual(35);
		for (const name of names) {
			expect(dark[name as string], `${name} in dark`).toBeDefined();
			expect(light[name as string], `${name} in light`).toBeDefined();
		}
	});

	it("reads the radius steps", () => {
		const radii = readRadii(css);
		expect(radii.xs).toBe("4px");
		expect(radii.full).toBe("999px");
	});
});
