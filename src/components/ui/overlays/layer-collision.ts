/**
 * How a floating layer keeps inside the viewport: it flips to the other side of its anchor when
 * the preferred side has no room, and otherwise slides along the edge, keeping its alignment.
 * Base UI would also flip the alignment, which the approved design does not do.
 */
export const layerCollision = {
	side: "flip",
	align: "shift",
	fallbackAxisSide: "none",
} as const;
