// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

import { standard, type Tolerance } from "./standard";

// Overlays and feedback: one target per open layer or feedback block.
export const overlaysTolerances = {
	"kit-overlays-menu": { maxRatio: 0.005, reason: standard },
	"kit-overlays-popover": { maxRatio: 0.005, reason: standard },
	"kit-overlays-tooltip": { maxRatio: 0.005, reason: standard },
	"kit-overlays-dialog": { maxRatio: 0.005, reason: standard },
	"kit-overlays-confirm": { maxRatio: 0.005, reason: standard },
	"kit-overlays-sheet": { maxRatio: 0.005, reason: standard },
	"kit-overlays-toasts": { maxRatio: 0.005, reason: standard },
	"kit-overlays-toast-error": { maxRatio: 0.005, reason: standard },
	"kit-overlays-banners": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
