// Shared by every area file: the entry shape and the reason most targets give.
// This is not an area file; the barrel and the duplicate-name test skip it.

export type Tolerance = { maxRatio: number; reason: string };

export const standard =
	"Anti-aliasing differences between two renders of the same design.";
