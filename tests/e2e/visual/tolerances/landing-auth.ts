// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.

import { standard, type Tolerance } from "./standard";

// The landing page's static sections and the auth pages' headings, then the populated design of
// each landing and auth screen through its kit entry.
export const landingAuthTolerances = {
	"landing-header": { maxRatio: 0.005, reason: standard },
	"landing-hero": { maxRatio: 0.005, reason: standard },
	"landing-how": { maxRatio: 0.005, reason: standard },
	"landing-feed-text": { maxRatio: 0.005, reason: standard },
	"landing-home-text": { maxRatio: 0.005, reason: standard },
	"landing-agents-text": { maxRatio: 0.005, reason: standard },
	"landing-privacy": { maxRatio: 0.005, reason: standard },
	"landing-close": { maxRatio: 0.005, reason: standard },
	"landing-footer": { maxRatio: 0.005, reason: standard },
	"auth-heading": { maxRatio: 0.005, reason: standard },
	"landing-screen": { maxRatio: 0.005, reason: standard },
	"sign-in-screen": { maxRatio: 0.005, reason: standard },
	"sign-up-screen": { maxRatio: 0.005, reason: standard },
	"check-email-screen": { maxRatio: 0.005, reason: standard },
	"forgot-password-screen": { maxRatio: 0.005, reason: standard },
	"reset-password-screen": { maxRatio: 0.005, reason: standard },
	"onboarding-screen": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
