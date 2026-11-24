// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

import { standard, type Tolerance } from "./standard";

// The home board: the bento engine's frames in view and edit mode.
export const homeTolerances = {
	"home-bento-view": { maxRatio: 0.005, reason: standard },
	"home-bento-edit": { maxRatio: 0.005, reason: standard },
	// The whole home screen, tile bodies included, in view and edit mode.
	"home-screen-view": { maxRatio: 0.005, reason: standard },
	"home-screen-edit": { maxRatio: 0.005, reason: standard },
	// Each preset layout applied to the whole screen, on desktop.
	"home-screen-preset-full": { maxRatio: 0.005, reason: standard },
	"home-screen-preset-balanced": { maxRatio: 0.005, reason: standard },
	"home-screen-preset-repos-first": { maxRatio: 0.005, reason: standard },
	"home-screen-preset-news-first": { maxRatio: 0.005, reason: standard },
	"home-screen-preset-minimal": { maxRatio: 0.005, reason: standard },
	"home-screen-preset-vietnamese": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
