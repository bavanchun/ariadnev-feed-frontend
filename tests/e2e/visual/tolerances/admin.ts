// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

import { standard, type Tolerance } from "./standard";

// The populated design of each admin screen through its kit entry.
export const adminTolerances = {
	"admin-screen": { maxRatio: 0.005, reason: standard },
	"admin-sources-screen": { maxRatio: 0.005, reason: standard },
	"admin-moderation-screen": { maxRatio: 0.005, reason: standard },
	"admin-users-screen": { maxRatio: 0.005, reason: standard },
	"admin-digests-screen": { maxRatio: 0.005, reason: standard },
	"admin-ingestion-screen": { maxRatio: 0.005, reason: standard },
	"admin-api-screen": { maxRatio: 0.005, reason: standard },
	"admin-audit-screen": { maxRatio: 0.005, reason: standard },
	"admin-source-dialog": { maxRatio: 0.005, reason: standard },
	"admin-user-sheet": { maxRatio: 0.005, reason: standard },
	"admin-moderation-sheet": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
