import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cn } from "#/lib/cn";

describe("cn", () => {
	it("joins conditional class names", () => {
		expect(cn("p-4", false && "hidden", ["gap-2", { flex: true }])).toBe(
			"p-4 gap-2 flex",
		);
	});

	it("keeps the later of two font sizes, including the custom steps", () => {
		expect(cn("text-sm", "text-md")).toBe("text-md");
		expect(cn("text-md", "text-xs")).toBe("text-xs");
		expect(cn("text-kbd", "text-2xl")).toBe("text-2xl");
		expect(cn("text-xl", "text-kbd")).toBe("text-kbd");
	});

	it("keeps a text colour and a font size together", () => {
		expect(cn("text-md", "text-fg-2")).toBe("text-md text-fg-2");
		expect(cn("text-kbd", "text-brand-text")).toBe("text-kbd text-brand-text");
		expect(cn("text-fg", "text-brand")).toBe("text-brand");
	});

	it("keeps the later of two radii, including the tiny-mark steps", () => {
		expect(cn("rounded-md", "rounded-lg")).toBe("rounded-lg");
		expect(cn("rounded-lg", "rounded-check")).toBe("rounded-check");
		expect(cn("rounded-hair", "rounded-full")).toBe("rounded-full");
	});

	it("keeps the later of two shadows", () => {
		expect(cn("shadow-1", "shadow-3")).toBe("shadow-3");
		expect(cn("shadow-4", "shadow-2")).toBe("shadow-2");
	});

	it("keeps the later of two font weights, leadings and stacking layers", () => {
		expect(cn("font-regular", "font-heavy")).toBe("font-heavy");
		expect(cn("leading-ui", "leading-body")).toBe("leading-body");
		expect(cn("z-raised", "z-tooltip")).toBe("z-tooltip");
	});

	it("does not merge classes from different groups", () => {
		expect(cn("rounded-md", "shadow-2", "text-md")).toBe(
			"rounded-md shadow-2 text-md",
		);
	});
});

describe("theme scales and cn", () => {
	// The merge configuration repeats scale names from theme.css. This guards the two
	// against drifting apart: every radius, shadow and text step in the theme must merge.
	const theme = readFileSync(
		new URL("../../src/styles/theme.css", import.meta.url),
		"utf8",
	);
	const names = (prefix: string) =>
		[...theme.matchAll(new RegExp(`--${prefix}-([a-z0-9]+):`, "g"))].map(
			(match) => match[1] as string,
		);

	it("treats every radius in the theme as one conflicting scale", () => {
		const radii = names("radius");
		expect(radii.length).toBeGreaterThan(8);
		for (const name of radii) {
			expect(cn("rounded-md", `rounded-${name}`)).toBe(`rounded-${name}`);
		}
	});

	it("treats every text size in the theme as one conflicting scale", () => {
		const sizes = names("text");
		expect(sizes.length).toBeGreaterThan(10);
		for (const name of sizes) {
			expect(cn("text-md", `text-${name}`)).toBe(`text-${name}`);
		}
	});

	it("treats every shadow utility as one conflicting scale", () => {
		const shadows = [...theme.matchAll(/@utility shadow-(\d)/g)].map(
			(match) => match[1] as string,
		);
		expect(shadows).toEqual(["1", "2", "3", "4"]);
		for (const name of shadows) {
			expect(cn("shadow-2", `shadow-${name}`)).toBe(`shadow-${name}`);
		}
	});
});
