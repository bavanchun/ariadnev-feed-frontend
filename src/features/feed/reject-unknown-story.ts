import type { QueryClient } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { featureScreenKey } from "#/app/feature-screen-core";
import { findFeatureSource } from "#/app/feature-sources";
import { problemStatus } from "#/lib/api/problem";
import { rootQueryOptions } from "#/lib/query/availability";

/**
 * Loads one story before its screen renders, so a story the API does not know answers with the
 * not-found screen and the 404 status instead of an error drawn after the response has started.
 * The view lands in the same cache entry the screen reads, so nothing is fetched twice. Any other
 * failure is left to the screen, which shows its generic error state.
 */
export async function rejectUnknownStory(
	queryClient: QueryClient,
	itemId: string,
): Promise<void> {
	const availability = await queryClient.ensureQueryData(rootQueryOptions);
	const source = findFeatureSource("feed");
	if (availability.feed !== "available" || !source) return;
	const params = { itemId };
	try {
		await queryClient.fetchQuery({
			queryKey: featureScreenKey("feed", params),
			queryFn: () => source.load(params),
			staleTime: 30_000,
		});
	} catch (error) {
		if (problemStatus(error) === 404) throw notFound();
	}
}
