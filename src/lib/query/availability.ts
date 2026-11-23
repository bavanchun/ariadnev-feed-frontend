import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import type { Availability, FeatureState } from "#/lib/api/availability";
import type { Feature } from "#/lib/api/features";
import { loadAvailabilityForRequest } from "#/server/availability-runtime";

/** What the API offers right now, read from its root document on the server. Never throws. */
export const getAvailability = createServerFn({ method: "GET" }).handler(
	(): Promise<Availability> => loadAvailabilityForRequest(),
);

export const rootQueryOptions = queryOptions({
	queryKey: ["root"],
	queryFn: () => getAvailability(),
	staleTime: 60_000,
});

/** Whether a feature is `available`, `unavailable` or `unreachable`; screens branch on it. */
export function useFeature(feature: Feature): FeatureState {
	return useSuspenseQuery({
		...rootQueryOptions,
		select: (availability) => availability[feature],
	}).data;
}
