import type { QueryClient } from "@tanstack/react-query";
import { featureScreenKey } from "#/app/feature-screen-core";
import { findFeatureSource } from "#/app/feature-sources";
import type { Availability } from "#/lib/api/availability";
import { rootQueryOptions } from "#/lib/query/availability";
import { homeTileIds } from "./catalogue";
import { tileFeatures } from "./tile-features";

/**
 * Loads every tile's view before the home screen renders, into the cache entry each tile's
 * `FeatureScreen` reads. Without it a tile with data is a skeleton in the first bytes and its
 * content is swapped in later in the stream, so the board changes height after the first paint
 * wherever a tile takes the height of what it shows. Only tiles whose feature the API offers and
 * a source can show are asked; the rest draw their unavailable state without data.
 *
 * It never throws and never retries: a tile whose view fails to load shows its own error state,
 * and an API that is down does not hold the page's first byte through a retry.
 */
export async function preloadHomeTiles(
	queryClient: QueryClient,
): Promise<void> {
	let availability: Availability;
	try {
		availability = await queryClient.ensureQueryData(rootQueryOptions);
	} catch {
		return;
	}
	await Promise.allSettled(
		homeTileIds.map((tile) => {
			const feature = tileFeatures[tile];
			const source = findFeatureSource(feature);
			if (availability[feature] !== "available" || !source) return undefined;
			const params = { tile };
			return queryClient.ensureQueryData({
				queryKey: featureScreenKey(feature, params),
				queryFn: () => source.load(params),
				retry: false,
			});
		}),
	);
}
