import { readFileSync } from "node:fs";
import { domAnimation, domMax } from "motion/react";
import { describe, expect, it } from "vitest";
import features from "#/lib/motion/features";
import { duration, ease } from "#/lib/motion/tokens";

const tokens = readFileSync(
	new URL("../../src/styles/tokens.css", import.meta.url),
	"utf8",
);

function tokenValue(name: string): string {
	const match = new RegExp(`${name}:\\s*([^;]+);`).exec(tokens);
	if (!match) throw new Error(`token ${name} not found`);
	return (match[1] as string).trim();
}

describe("motion tokens", () => {
	it("durations equal the --dur-* tokens in milliseconds", () => {
		for (const [step, ms] of Object.entries(duration)) {
			expect(tokenValue(`--dur-${step}`)).toBe(`${ms}ms`);
		}
	});

	it("easings equal the --ease-* tokens", () => {
		const names = { out: "out", inOut: "in-out", in: "in", spring: "spring" };
		for (const [key, points] of Object.entries(ease)) {
			const cssName = names[key as keyof typeof names];
			expect(tokenValue(`--ease-${cssName}`)).toBe(
				`cubic-bezier(${points.join(", ")})`,
			);
		}
	});
});

describe("motion features", () => {
	it("loads domMax, which carries layout animation and drag", () => {
		expect(features).toBe(domMax);
		expect(domMax).toHaveProperty("layout");
		expect(domMax).toHaveProperty("drag");
	});

	it("is not domAnimation, which has neither", () => {
		expect(domAnimation).not.toHaveProperty("layout");
		expect(domAnimation).not.toHaveProperty("drag");
	});
});
