import type { LayoutTile } from "#/components/bento/model";

export const presetIds = [
	"full",
	"balanced",
	"repos-first",
	"news-first",
	"minimal",
	"vietnamese",
] as const;

export type PresetId = (typeof presetIds)[number];

/** The layouts a member can start from, in 12-column units. */
export const presets: Record<PresetId, readonly LayoutTile[]> = {
	full: [
		{ id: "pulse", w: 4, h: 2 },
		{ id: "digest", w: 4, h: 2 },
		{ id: "rising", w: 4, h: 2 },
		{ id: "top-repos", w: 8, h: 4 },
		{ id: "live", w: 4, h: 4 },
		{ id: "latest-news", w: 6, h: 4 },
		{ id: "releases", w: 6, h: 2 },
		{ id: "languages", w: 3, h: 2 },
		{ id: "vietnamese", w: 3, h: 2 },
		{ id: "saved", w: 12, h: 2 },
	],
	balanced: [
		{ id: "pulse", w: 4, h: 2 },
		{ id: "top-repos", w: 8, h: 4 },
		{ id: "rising", w: 4, h: 2 },
		{ id: "latest-news", w: 6, h: 4 },
		{ id: "releases", w: 6, h: 2 },
		{ id: "digest", w: 6, h: 2 },
	],
	"repos-first": [
		{ id: "top-repos", w: 8, h: 4 },
		{ id: "rising", w: 4, h: 2 },
		{ id: "languages", w: 4, h: 2 },
		{ id: "releases", w: 6, h: 2 },
		{ id: "pulse", w: 6, h: 2 },
	],
	"news-first": [
		{ id: "latest-news", w: 8, h: 4 },
		{ id: "digest", w: 4, h: 2 },
		{ id: "vietnamese", w: 4, h: 2 },
		{ id: "releases", w: 6, h: 3 },
		{ id: "top-repos", w: 6, h: 3 },
	],
	minimal: [
		{ id: "pulse", w: 4, h: 3 },
		{ id: "top-repos", w: 8, h: 3 },
		{ id: "latest-news", w: 12, h: 3 },
	],
	vietnamese: [
		{ id: "vietnamese", w: 6, h: 4 },
		{ id: "digest", w: 6, h: 2 },
		{ id: "pulse", w: 3, h: 2 },
		{ id: "rising", w: 3, h: 2 },
		{ id: "latest-news", w: 6, h: 4 },
		{ id: "top-repos", w: 6, h: 4 },
		{ id: "saved", w: 12, h: 2 },
	],
};

/** What a new board starts as, and what Reset returns to. */
export const defaultLayout: readonly LayoutTile[] = presets.full;
