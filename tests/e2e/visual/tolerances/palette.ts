// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

import { standard, type Tolerance } from "./standard";

// The command palette, open over the design kit with an empty query.
export const paletteTolerances = {
	"palette-empty": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
