import type { QueryClient } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import type { Feature } from "#/lib/api/features";
import { problemStatus } from "#/lib/api/problem";
import { rootQueryOptions } from "#/lib/query/availability";
import { featureScreenKey } from "./feature-screen-core";
import { findFeatureSource } from "./feature-sources";

/**
 * Loads the item a detail screen shows before the screen renders, so an item the API does not
 * know answers with the not-found screen and the 404 status instead of an error drawn after the
 * response has started. The view lands in the cache entry `FeatureScreen` reads for the same
 * feature and params, so nothing is fetched twice. When the API does not offer the feature, or
 * no source can show it, nothing is asked and the screen shows its unavailable state. Any other
 * failure is left to the screen, which shows its generic error state.
 */
export async function rejectUnknownItem(
	queryClient: QueryClient,
	feature: Feature,
	params: unknown,
): Promise<void> {
	const availability = await queryClient.ensureQueryData(rootQueryOptions);
	const source = findFeatureSource(feature);
	if (availability[feature] !== "available" || !source) return;
	try {
		await queryClient.fetchQuery({
			queryKey: featureScreenKey(feature, params),
			queryFn: () => source.load(params),
			staleTime: 30_000,
		});
	} catch (error) {
		if (problemStatus(error) === 404) throw notFound();
	}
}
