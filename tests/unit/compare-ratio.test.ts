import { describe, expect, it } from "vitest";
import {
	countMaskedPixels,
	maskColourRgb,
	mismatchRatio,
} from "../e2e/support/mismatch-ratio";

function image(pixels: [number, number, number][]): Uint8Array {
	return Uint8Array.from(pixels.flatMap(([r, g, b]) => [r, g, b, 255]));
}

const [r, g, b] = maskColourRgb;

describe("masked pixels in a comparison", () => {
	it("counts only pixels of the mask colour", () => {
		const data = image([
			[r, g, b],
			[0, 0, 0],
			[r, g, b],
			[255, 255, 255],
		]);
		expect(countMaskedPixels(data)).toBe(2);
	});

	it("measures the mismatch against the pixels that were compared", () => {
		// 100 pixels, 10 mismatched, none masked.
		expect(mismatchRatio(10, 100, 0)).toBeCloseTo(0.1);
		// The same 10 mismatches with 90 pixels masked are a tenth of a region, not a hundredth.
		expect(mismatchRatio(10, 100, 90)).toBeCloseTo(1);
	});

	it("does not let a heavily masked region pass more easily", () => {
		const tolerance = 0.005;
		const mismatched = 20;
		const total = 10_000;
		// Unmasked: 0.2 % passes. With 90 % masked the same mismatch is 2 % and fails.
		expect(mismatchRatio(mismatched, total, 0)).toBeLessThan(tolerance);
		expect(mismatchRatio(mismatched, total, 9_000)).toBeGreaterThan(tolerance);
	});

	it("never passes a region that is fully masked and still mismatched", () => {
		expect(mismatchRatio(0, 100, 100)).toBe(0);
		expect(mismatchRatio(3, 100, 100)).toBe(1);
	});
});
