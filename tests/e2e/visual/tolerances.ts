// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

export type Tolerance = { maxRatio: number; reason: string };

const standard =
	"Anti-aliasing differences between two renders of the same design.";

export const tolerances = {
	"kit-themes": { maxRatio: 0.005, reason: standard },
	"kit-colour": { maxRatio: 0.005, reason: standard },
	"kit-type": { maxRatio: 0.005, reason: standard },
	"kit-space": { maxRatio: 0.005, reason: standard },
	"kit-motion": { maxRatio: 0.005, reason: standard },
	"kit-display-badges": { maxRatio: 0.005, reason: standard },
	"kit-display-cards": { maxRatio: 0.005, reason: standard },
	"kit-display-table": { maxRatio: 0.005, reason: standard },
	"kit-display-list": { maxRatio: 0.005, reason: standard },
	"kit-display-data": { maxRatio: 0.005, reason: standard },
	"kit-display-nav": { maxRatio: 0.005, reason: standard },
	"kit-display-states": { maxRatio: 0.005, reason: standard },
	"kit-display-progress": { maxRatio: 0.005, reason: standard },
	"kit-icons": {
		maxRatio: 0.015,
		reason: "Lucide geometry differs from the prototype's hand-drawn paths.",
	},
	"kit-charts": { maxRatio: 0.01, reason: "anti-aliased SVG strokes" },
	// Actions and form controls: one target per block of the prototype's components section.
	"kit-actions-buttons": { maxRatio: 0.005, reason: standard },
	"kit-actions-chips": { maxRatio: 0.005, reason: standard },
	"kit-inputs-fields": { maxRatio: 0.005, reason: standard },
	"kit-inputs-selection": { maxRatio: 0.005, reason: standard },
	"kit-inputs-segments": { maxRatio: 0.005, reason: standard },
	// Overlays and feedback: one target per open layer or feedback block.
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

export type ToleranceTarget = keyof typeof tolerances;
