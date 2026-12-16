import type { FeatureSource } from "#/app/feature-sources";
import type { HomeTileId } from "#/features/home/catalogue";
import type { Period, RankingsView } from "../model";
import { getRankings, getRankingTile } from "../rankings-functions";

export const feature = "rankings" as const;

/** What a screen asks the rankings for: a period's page, or what a home tile draws. */
type RankingsParams = { period?: Period; tile?: HomeTileId };

/** Tiles that read the rankings but need figures they do not have yet. */
const tilesWithoutData = new Set<HomeTileId>(["pulse"]);

/** A tile checks the shape it got; the view is that tile's own type. */
export async function load(params?: unknown): Promise<RankingsView> {
	const { period = "day", tile } = (params ?? {}) as RankingsParams;
	if (tile === undefined) return getRankings({ data: { period } });
	if (tilesWithoutData.has(tile)) return {} as RankingsView;
	return (await getRankingTile({
		data: { tile },
	})) as unknown as RankingsView;
}

export const source: FeatureSource<"rankings"> = { feature, load };
