// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

import { standard, type Tolerance } from "./standard";

// Kit display section: one target per block.
export const displayTolerances = {
	"kit-display-badges": { maxRatio: 0.005, reason: standard },
	"kit-display-cards": { maxRatio: 0.005, reason: standard },
	"kit-display-table": { maxRatio: 0.005, reason: standard },
	"kit-display-list": { maxRatio: 0.005, reason: standard },
	"kit-display-data": { maxRatio: 0.005, reason: standard },
	"kit-display-nav": { maxRatio: 0.005, reason: standard },
	"kit-display-states": { maxRatio: 0.005, reason: standard },
	"kit-display-progress": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
