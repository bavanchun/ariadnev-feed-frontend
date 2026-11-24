// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

import { standard, type Tolerance } from "./standard";

// The populated design of each member screen, through its kit entry.
export const accountTolerances = {
	"saved-screen": { maxRatio: 0.005, reason: standard },
	"collections-screen": { maxRatio: 0.005, reason: standard },
	"collection-screen": { maxRatio: 0.005, reason: standard },
	"import-stars-screen": { maxRatio: 0.005, reason: standard },
	"account-screen": { maxRatio: 0.005, reason: standard },
	"account-preferences-screen": { maxRatio: 0.005, reason: standard },
	"account-api-keys-screen": { maxRatio: 0.005, reason: standard },
	"account-ai-screen": { maxRatio: 0.005, reason: standard },
	"account-privacy-screen": { maxRatio: 0.005, reason: standard },
	"notifications-screen": { maxRatio: 0.005, reason: standard },
	// The live routes, compared by their header frame while their APIs do not exist.
	"account-route-frame": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
