// The largest share of mismatched pixels each comparison may show. A target is one named
// comparison with the prototype; its entry says how much difference is accepted and why.
//
// Raising a value needs the project lead's approval in the pull request. A section must not
// raise its value to hide icon differences: icon boxes are masked on both sides, so Lucide's
// path drawing never counts. Only the icon grid, which compares the glyphs themselves, may
// carry a higher value.
//
// Values live in one file per area under ./tolerances/. A new phase adds its own area file (or
// appends to its own), imports it below in alphabetical order, and never edits another area's file.

import { accountTolerances } from "./tolerances/account";
import { actionsTolerances } from "./tolerances/actions";
import { adminTolerances } from "./tolerances/admin";
import { chartsTolerances } from "./tolerances/charts";
import { coreTolerances } from "./tolerances/core";
import { displayTolerances } from "./tolerances/display";
import { foundationTolerances } from "./tolerances/foundation";
import { homeTolerances } from "./tolerances/home";
import { landingAuthTolerances } from "./tolerances/landing-auth";
import { overlaysTolerances } from "./tolerances/overlays";
import { paletteTolerances } from "./tolerances/palette";
import { pwaTolerances } from "./tolerances/pwa";
import { shellTolerances } from "./tolerances/shell";

export type { Tolerance } from "./tolerances/standard";

export const tolerances = {
	...accountTolerances,
	...actionsTolerances,
	...adminTolerances,
	...chartsTolerances,
	...coreTolerances,
	...displayTolerances,
	...foundationTolerances,
	...homeTolerances,
	...landingAuthTolerances,
	...overlaysTolerances,
	...paletteTolerances,
	...pwaTolerances,
	...shellTolerances,
};

export type ToleranceTarget = keyof typeof tolerances;
