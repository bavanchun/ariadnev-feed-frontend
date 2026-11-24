import type { Feature } from "#/lib/api/features";
import type { HomeTileId } from "./catalogue";

/** The API feature each tile reads: a tile shows its populated body only when the feature is on. */
export const tileFeatures: Record<HomeTileId, Feature> = {
	pulse: "rankings",
	"top-repos": "rankings",
	rising: "rankings",
	"latest-news": "feed",
	releases: "feed",
	languages: "rankings",
	digest: "digests",
	vietnamese: "feed",
	saved: "savedItems",
	live: "liveUpdates",
};
