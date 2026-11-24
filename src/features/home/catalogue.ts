import type { Catalogue, LayoutTile } from "#/components/bento/model";

/**
 * The tile kinds of the home board, with the size each starts at and the smallest it may take.
 * Widths are in 12-column units. No tile may sit at half width on the phone grid, so every tile
 * takes the full row there and the grid fits each tile to its content.
 */
export const homeCatalogue = [
	{ id: "pulse", w: 4, h: 2, minW: 3, minH: 2 },
	{ id: "top-repos", w: 8, h: 4, minW: 4, minH: 3 },
	{ id: "rising", w: 4, h: 2, minW: 3, minH: 2 },
	{ id: "latest-news", w: 6, h: 4, minW: 4, minH: 3 },
	{ id: "releases", w: 6, h: 2, minW: 3, minH: 2 },
	{ id: "languages", w: 4, h: 2, minW: 3, minH: 2 },
	{ id: "digest", w: 4, h: 2, minW: 3, minH: 2 },
	{ id: "vietnamese", w: 4, h: 2, minW: 3, minH: 2 },
	{ id: "saved", w: 4, h: 3, minW: 3, minH: 2 },
	{ id: "live", w: 4, h: 4, minW: 3, minH: 2 },
] as const satisfies Catalogue;

export type HomeTileId = (typeof homeCatalogue)[number]["id"];

export const homeTileIds: readonly HomeTileId[] = homeCatalogue.map(
	(entry) => entry.id,
);

export function isHomeTileId(id: string): id is HomeTileId {
	return homeTileIds.includes(id as HomeTileId);
}

export type HomeLayout = readonly LayoutTile[];
