// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

import { standard, type Tolerance } from "./standard";

// Actions and form controls: one target per block of the prototype's components section.
export const actionsTolerances = {
	"kit-actions-buttons": { maxRatio: 0.005, reason: standard },
	"kit-actions-chips": { maxRatio: 0.005, reason: standard },
	"kit-inputs-fields": { maxRatio: 0.005, reason: standard },
	"kit-inputs-selection": { maxRatio: 0.005, reason: standard },
	"kit-inputs-segments": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
