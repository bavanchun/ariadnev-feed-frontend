import "@tanstack/react-start/server-only";
import type { Availability } from "#/lib/api/availability";
import { getRoot } from "#/lib/api/generated/client/ariadnevFeedAPI";
import type { HalResource } from "#/lib/api/hal";
import { ApiProblem } from "#/lib/api/problem";
import { discoveryAnswers, loadAvailability } from "./availability";
import { getEnv } from "./bindings";
import { createMemo } from "./memo";

// Module-level, so every request in this Worker instance shares them for 60 seconds.
const rootMemo = createMemo<HalResource>(60_000);
const discoveryMemo = createMemo<boolean>(60_000);

export function loadAvailabilityForRequest(): Promise<Availability> {
	return loadAvailability({
		env: getEnv(),
		fetchRoot: async (options) => {
			const response = await getRoot(options);
			// The request function throws for every error status; this narrows the type for the compiler.
			if (response.status !== 200)
				throw new ApiProblem({ status: response.status });
			return response.data;
		},
		fetchDiscovery: (url) => discoveryAnswers(url),
		rootMemo,
		discoveryMemo,
	});
}
