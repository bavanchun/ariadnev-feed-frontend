/** The colour Playwright paints over a masked element; the same on both sides of a comparison. */
export const maskColourRgb = [255, 0, 255] as const;

/**
 * How many pixels of an RGBA image are the mask colour. Both sides paint the same regions, so
 * these pixels agree by construction and say nothing about the match.
 */
export function countMaskedPixels(data: Uint8Array | Buffer): number {
	const [red, green, blue] = maskColourRgb;
	let count = 0;
	for (let at = 0; at + 3 < data.length; at += 4) {
		if (data[at] === red && data[at + 1] === green && data[at + 2] === blue) {
			count++;
		}
	}
	return count;
}

/**
 * The share of compared pixels that differ. Masked pixels are left out of the denominator, so
 * a region that is mostly masked cannot pass more easily than one that is not: the mismatch is
 * measured against the pixels that were really compared. A fully masked region has nothing to
 * compare and reports every mismatch as is, so it can never pass by hiding.
 */
export function mismatchRatio(
	mismatched: number,
	totalPixels: number,
	maskedPixels: number,
): number {
	const compared = totalPixels - maskedPixels;
	return compared > 0 ? mismatched / compared : mismatched > 0 ? 1 : 0;
}
