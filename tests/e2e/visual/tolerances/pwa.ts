import { standard, type Tolerance } from "./standard";

// The offline page: the header, the actions and the figure frame against the prototype's error
// screen, which it shares its layout with.
export const pwaTolerances = {
	"pwa-offline": { maxRatio: 0.005, reason: standard },
} as const satisfies Record<string, Tolerance>;
