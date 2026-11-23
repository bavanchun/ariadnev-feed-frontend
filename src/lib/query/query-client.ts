import { QueryClient } from "@tanstack/react-query";
import { problemStatus } from "#/lib/api/problem";

/** Retry an unreachable API or a server error once, and a refused request (4xx) never. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
	const status = problemStatus(error);
	if (status !== null && status >= 400 && status < 500) return false;
	return failureCount < 1;
}

/** One client per request on the server, one per tab in the browser. */
export function createQueryClient(): QueryClient {
	return new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				// Public lists do not need a refetch every time the tab regains focus.
				refetchOnWindowFocus: false,
				retry: shouldRetry,
			},
		},
	});
}
